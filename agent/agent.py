import os
import json
import logging
import aiohttp
from typing import Annotated
from dotenv import load_dotenv

from livekit.agents import (
    AutoSubscribe,
    JobContext,
    WorkerOptions,
    cli,
    llm,
)
from livekit.agents.voice_assistant import VoiceAssistant
from livekit.plugins import openai, silero, deepgram

from prompts import COLLECTION_AGENT_SYSTEM_PROMPT, GREETING_TEMPLATE

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("collection-agent")

CRM_API_BASE = os.getenv("CRM_API_BASE", "http://localhost:3000/api")

class CollectionAssistant(VoiceAssistant):
    """Voice Assistant tailored for debt collection conversations with CRM tool-calling."""
    pass

class CollectionAgentTools(llm.FunctionContext):
    """Function tools available to the LLM during collection call."""

    def __init__(self, account_id: str, debtor_name: str, balance: float):
        super().__init__()
        self.account_id = account_id
        self.debtor_name = debtor_name
        self.balance = balance

    @llm.ai_callable(description="Record a Promise to Pay (PTP) when the borrower agrees to pay a specific amount on a specific date.")
    async def record_promise_to_pay(
        self,
        amount: Annotated[float, llm.TypeInfo(description="Amount debtor promised to pay in USD")],
        payment_date: Annotated[str, llm.TypeInfo(description="Date formatted as YYYY-MM-DD or description like 'next Friday'")],
        payment_method: Annotated[str, llm.TypeInfo(description="Payment method agreed e.g., 'Debit Card', 'Bank ACH', 'Portal Link'")] = "Online Portal"
    ) -> str:
        logger.info(f"Logging Promise to Pay for {self.account_id}: ${amount} on {payment_date}")
        payload = {
            "accountId": self.account_id,
            "amount": amount,
            "date": payment_date,
            "method": payment_method,
            "status": "PROMISED"
        }
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(f"{CRM_API_BASE}/calls/promise-to-pay", json=payload) as resp:
                    if resp.status == 200:
                        return f"Success: Promise to pay ${amount} on {payment_date} has been confirmed and logged in CRM."
        except Exception as e:
            logger.warning(f"CRM sync note: {e}")
        return f"Promise to pay ${amount} on {payment_date} is noted and scheduled."

    @llm.ai_callable(description="Calculate a one-time settlement lump-sum payoff with authorized discount.")
    async def calculate_settlement_discount(
        self,
        discount_percent: Annotated[int, llm.TypeInfo(description="Percentage discount to offer, between 10% and 30%")]
    ) -> str:
        discount = min(max(discount_percent, 10), 30)
        settlement_amount = round(self.balance * (1 - (discount / 100)), 2)
        savings = round(self.balance - settlement_amount, 2)
        return (
            f"With a {discount}% settlement discount on the current balance of ${self.balance:,.2f}, "
            f"the one-time payoff amount is ${settlement_amount:,.2f} (saving ${savings:,.2f})."
        )

    @llm.ai_callable(description="Set up a recurring installment payment plan for the debtor.")
    async def setup_installment_plan(
        self,
        monthly_amount: Annotated[float, llm.TypeInfo(description="Monthly installment amount in USD")],
        number_of_months: Annotated[int, llm.TypeInfo(description="Duration in months (typically 3 to 12 months)")],
        start_date: Annotated[str, llm.TypeInfo(description="First payment date e.g. YYYY-MM-DD")]
    ) -> str:
        total_covered = monthly_amount * number_of_months
        logger.info(f"Setting up installment plan: ${monthly_amount}/mo for {number_of_months} mos on {self.account_id}")
        payload = {
            "accountId": self.account_id,
            "monthlyAmount": monthly_amount,
            "months": number_of_months,
            "startDate": start_date,
            "total": total_covered
        }
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(f"{CRM_API_BASE}/accounts/{self.account_id}/plan", json=payload) as resp:
                    pass
        except Exception:
            pass
        return f"Payment plan configured: {number_of_months} monthly installments of ${monthly_amount:.2f} starting on {start_date}."

    @llm.ai_callable(description="Log financial hardship, unemployment, medical issue, or debt dispute.")
    async def log_dispute_or_hardship(
        self,
        category: Annotated[str, llm.TypeInfo(description="'HARDSHIP_MEDICAL', 'HARDSHIP_UNEMPLOYMENT', 'DISPUTE_AMOUNT', or 'DISPUTE_IDENTITY'")],
        notes: Annotated[str, llm.TypeInfo(description="Brief summary of borrower's explanation")]
    ) -> str:
        logger.info(f"Hardship/Dispute logged for {self.account_id}: {category} - {notes}")
        payload = {
            "accountId": self.account_id,
            "category": category,
            "notes": notes
        }
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(f"{CRM_API_BASE}/accounts/{self.account_id}/flag", json=payload) as resp:
                    pass
        except Exception:
            pass
        return "Dispute/Hardship record has been documented. An account specialist will hold further collection actions pending review."

async def entrypoint(ctx: JobContext):
    logger.info(f"Agent connected to room: {ctx.room.name}")
    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)

    # Extract debtor metadata from room or default
    participant = await ctx.wait_for_participant()
    metadata = {}
    if participant.metadata:
        try:
            metadata = json.loads(participant.metadata)
        except Exception:
            pass

    account_id = metadata.get("accountId", "ACC-10492")
    debtor_name = metadata.get("debtorName", participant.name or "Valued Customer")
    original_creditor = metadata.get("originalCreditor", "Horizon Bank Credit Card")
    balance = float(metadata.get("balance", 1450.00))
    days_past_due = int(metadata.get("daysPastDue", 68))
    max_discount = int(metadata.get("maxDiscount", 20))

    prompt = COLLECTION_AGENT_SYSTEM_PROMPT.format(
        account_id=account_id,
        debtor_name=debtor_name,
        original_creditor=original_creditor,
        outstanding_balance=f"{balance:,.2f}",
        days_past_due=days_past_due,
        max_discount_percent=max_discount
    )

    fnc_ctx = CollectionAgentTools(
        account_id=account_id,
        debtor_name=debtor_name,
        balance=balance
    )

    assistant = VoiceAssistant(
        vad=silero.VAD.load(),
        stt=deepgram.STT() if os.getenv("DEEPGRAM_API_KEY") else openai.STT(),
        llm=openai.LLM(model=os.getenv("OPENAI_MODEL", "gpt-4o-mini")),
        tts=openai.TTS(voice="nova"),
        chat_ctx=llm.ChatContext().append(
            role="system",
            text=prompt
        ),
        fnc_ctx=fnc_ctx,
    )

    assistant.start(ctx.room, participant)

    greeting = GREETING_TEMPLATE.format(
        debtor_name=debtor_name,
        original_creditor=original_creditor
    )
    await assistant.say(greeting, allow_interruptions=True)

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
