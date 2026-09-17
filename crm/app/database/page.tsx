'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Database as DbIcon,
  Table as TableIcon,
  Terminal,
  Play,
  CheckCircle2,
  HardDrive,
  Layers,
  RefreshCw
} from 'lucide-react';

export default function DatabasePage() {
  const [data, setData] = useState<any>(null);
  const [activeTable, setActiveTable] = useState<string>('accounts');
  const [customQuery, setCustomQuery] = useState('{ "status": { "$exists": true } }');
  const [queryResults, setQueryResults] = useState<any[] | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);
  const isFetchingRef = useRef(false);
  const isQueryingRef = useRef(false);

  const fetchDatabaseInfo = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const res = await fetch('/api/database');
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.tables && json.tables.length > 0 && !activeTable) {
          setActiveTable(json.tables[0].tableName);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      isFetchingRef.current = false;
    }
  }, [activeTable]);

  useEffect(() => {
    fetchDatabaseInfo();
  }, [fetchDatabaseInfo]);

  const handleRunQuery = async () => {
    if (isQueryingRef.current || isQuerying) return;
    isQueryingRef.current = true;
    setIsQuerying(true);
    setQueryError(null);
    try {
      const res = await fetch('/api/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: customQuery })
      });
      const json = await res.json();
      if (!res.ok) {
        setQueryError(json.error || 'Query failed');
        setQueryResults(null);
      } else {
        setQueryResults(json.results || []);
      }
    } catch (err: any) {
      setQueryError(err.message);
    } finally {
      isQueryingRef.current = false;
      setIsQuerying(false);
    }
  };

  const selectedTableObj = data?.tables?.find((t: any) => t.tableName === activeTable);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 flex items-center gap-1">
              <DbIcon className="w-3 h-3 text-zinc-600 dark:text-zinc-300" /> Enterprise Data Ledger
            </span>
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Portfolio Ledger &amp; Data Explorer</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">Live audit of debtor accounts, recovery transactions, campaign records, and ledger queries.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDatabaseInfo}
            className="inline-flex items-center gap-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 text-xs font-semibold px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Ledger</span>
          </button>
        </div>
      </div>

      {/* Database Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold uppercase">Ledger Partition</span>
            <HardDrive className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">Dedicated Tenant Vault</div>
          <div className="text-[11px] text-zinc-500 font-mono mt-0.5">Encrypted &amp; ACID Compliant</div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold uppercase">Total Entities</span>
            <Layers className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">{data?.tables?.length || 5} Primary Datasets</div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">accounts, calls, campaigns, organizations, users</div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold uppercase">Ledger Sync</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white mt-1">Real-Time Sync</div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Auto-committed across Voice Agent calls</div>
        </div>
      </div>

      {/* Interactive MongoDB Query Console */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3 transition-colors">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            <h2 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">Live Ledger Query Console</h2>
          </div>
          <button
            onClick={handleRunQuery}
            disabled={isQuerying}
            className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 font-bold text-xs px-3.5 py-1.5 rounded-lg shadow transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-3 h-3 text-white dark:text-zinc-950" />
            <span>{isQuerying ? 'Executing...' : 'Run Query'}</span>
          </button>
        </div>

        <label htmlFor="mongo-query-editor" className="sr-only">Ledger Filter Query Input</label>
        <textarea
          id="mongo-query-editor"
          rows={3}
          value={customQuery}
          onChange={(e) => setCustomQuery(e.target.value)}
          className="w-full font-mono text-xs p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-200 focus:outline-none focus:border-zinc-500 transition-colors"
        />

        {queryError && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-zinc-950 border border-red-200 dark:border-zinc-700 text-xs text-red-700 dark:text-zinc-300">
            Error: {queryError}
          </div>
        )}

        {queryResults && (
          <div className="space-y-2 pt-2">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">{queryResults.length} records returned</div>
            <div className="max-h-64 overflow-x-auto overflow-y-auto border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950">
              <table className="w-full text-left text-xs font-mono">
                {queryResults.length > 0 && (
                  <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900/60 sticky top-0">
                    <tr>
                      {Object.keys(queryResults[0]).map((key) => (
                        <th key={key} className="p-2.5 whitespace-nowrap">{key}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 text-zinc-800 dark:text-zinc-300">
                  {queryResults.map((row) => {
                    const rowKey = String(row.id ?? row.uuid ?? Object.values(row).join('-'));
                    return (
                      <tr key={rowKey} className="hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
                        {Object.entries(row).map(([colKey, val]) => (
                          <td key={`${rowKey}-${colKey}`} className="p-2.5 whitespace-nowrap">
                            {typeof val === 'object' ? JSON.stringify(val) : String(val ?? '')}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Table Schema & Data Viewer */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4 transition-colors">
        {/* Table Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-zinc-200 dark:border-zinc-800">
          {data?.tables?.map((t: any) => (
            <button
              key={t.tableName}
              onClick={() => setActiveTable(t.tableName)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTable === t.tableName
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-bold'
                  : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800 dark:text-zinc-400 dark:hover:text-white border border-zinc-200 dark:border-zinc-800'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>{t.tableName}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTable === t.tableName
                  ? 'bg-zinc-700 text-white dark:bg-zinc-300 dark:text-zinc-950'
                  : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
              }`}>
                {t.rowCount} records
              </span>
            </button>
          ))}
        </div>

        {selectedTableObj && (
          <div className="space-y-4">
            {/* Columns Schema */}
            <div>
              <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-2">Schema Fields &amp; Attributes:</h3>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2 text-[11px] font-mono">
                {selectedTableObj.columns.map((c: any) => (
                  <div key={c.name} className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-0.5">
                    <div className="text-zinc-900 dark:text-white font-bold truncate">{c.name}</div>
                    <div className="text-zinc-500 text-[10px]">{c.type} {c.pk ? '• Primary Key' : ''}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sample Rows */}
            <div className="pt-2">
              <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-2">Ledger Records in `{activeTable}`:</h3>
              <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900/60">
                    <tr>
                      {selectedTableObj.columns.map((col: any) => (
                        <th key={col.name} className="p-2.5 whitespace-nowrap">{col.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 text-zinc-800 dark:text-zinc-300">
                    {selectedTableObj.sampleRows.map((row: any, rIdx: number) => {
                      const sampleKey = row.id ? `sample-${row.id}` : `sample-row-${rIdx}`;
                      return (
                        <tr key={sampleKey} className="hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
                          {selectedTableObj.columns.map((col: any) => (
                            <td key={`${sampleKey}-${col.name}`} className="p-2.5 whitespace-nowrap max-w-[240px] truncate">
                              {String(row[col.name] ?? '')}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
