import type { VirtualFile } from "../types";

export interface SqlColumn {
  name: string;
  type: "INTEGER" | "TEXT" | "REAL" | "BOOLEAN";
  isPk?: boolean;
}

export interface SqlTable {
  name: string;
  columns: SqlColumn[];
  rows: Record<string, any>[];
}

function splitTopLevelBooleanClauses(expr: string, keyword: "AND" | "OR"): string[] {
  const clauses: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
      i++;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      i++;
      continue;
    }

    if (!inSingle && !inDouble) {
      const rest = expr.slice(i);
      const regex = keyword === "AND" ? /^\s+AND\s+/i : /^\s+OR\s+/i;
      const match = rest.match(regex);
      if (match) {
        clauses.push(current.trim());
        current = "";
        i += match[0].length;
        continue;
      }
    }

    current += ch;
    i++;
  }

  if (current.trim()) {
    clauses.push(current.trim());
  }
  return clauses;
}

function resolveRowValue(row: Record<string, any>, rawCol: string): any {
  if (Object.prototype.hasOwnProperty.call(row, rawCol)) {
    return row[rawCol];
  }
  if (rawCol.includes(".")) {
    const shortCol = rawCol.split(".").pop()!;
    if (Object.prototype.hasOwnProperty.call(row, shortCol)) {
      return row[shortCol];
    }
  }
  const lowerTarget = rawCol.toLowerCase();
  const matchedKey = Object.keys(row).find((k) => k.toLowerCase() === lowerTarget);
  return matchedKey ? row[matchedKey] : undefined;
}

function evaluateAtomicCondition(clause: string, row: Record<string, any>): boolean {
  const cleaned = clause.trim().replace(/;$/, "");
  if (!cleaned) return true;

  const isNullMatch = cleaned.match(/^([a-zA-Z0-9_.]+)\s+IS\s+(NOT\s+)?NULL$/i);
  if (isNullMatch) {
    const val = resolveRowValue(row, isNullMatch[1]);
    const isNotNull = Boolean(isNullMatch[2]);
    const isNull = val === null || val === undefined;
    return isNotNull ? !isNull : isNull;
  }

  const match = cleaned.match(/^([a-zA-Z0-9_.]+)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
  if (!match) return true;

  const col = match[1].trim();
  const op = match[2].trim().toUpperCase();
  const expectedRaw = match[3].trim();

  let expected: any = expectedRaw;
  if (/^['"].*['"]$/.test(expectedRaw)) {
    expected = expectedRaw.slice(1, -1);
  } else if (expectedRaw.toLowerCase() === "true") {
    expected = true;
  } else if (expectedRaw.toLowerCase() === "false") {
    expected = false;
  } else if (expectedRaw.toLowerCase() === "null") {
    expected = null;
  } else if (!isNaN(Number(expectedRaw))) {
    expected = Number(expectedRaw);
  }

  const val = resolveRowValue(row, col);

  if (op === "=") return String(val).toLowerCase() === String(expected).toLowerCase();
  if (op === "!=" || op === "<>") return String(val).toLowerCase() !== String(expected).toLowerCase();
  if (op === ">") return Number(val) > Number(expected);
  if (op === "<") return Number(val) < Number(expected);
  if (op === ">=") return Number(val) >= Number(expected);
  if (op === "<=") return Number(val) <= Number(expected);
  if (op === "LIKE") {
    const escaped = String(expected).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
    const regex = new RegExp(`^${escaped}$`, "i");
    return regex.test(String(val ?? ""));
  }
  return true;
}

/**
 * Evaluates SQL WHERE expressions supporting AND / OR precedence (OR lowest, AND highest),
 * comparison operators, LIKE wildcards, and IS [NOT] NULL without breaking inside quoted strings.
 */
export function evaluateWhereCondition(expr: string, row: Record<string, any>): boolean {
  try {
    const orParts = splitTopLevelBooleanClauses(expr, "OR");
    if (orParts.length === 0) return true;
    return orParts.some((orClause) => {
      const andParts = splitTopLevelBooleanClauses(orClause, "AND");
      return andParts.every((andClause) => evaluateAtomicCondition(andClause, row));
    });
  } catch {
    return true;
  }
}

/**
 * Merges two joined table rows while preserving primary columns on conflict and exposing
 * table-prefixed aliases (`table.col`) for unambiguous field selection.
 */
export function mergeJoinedRows(
  leftRow: Record<string, any>,
  rightRow: Record<string, any>,
  leftTableName: string,
  rightTableName: string
): Record<string, any> {
  const merged: Record<string, any> = {};

  for (const [k, v] of Object.entries(rightRow)) {
    merged[k] = v;
    merged[`${rightTableName}.${k}`] = v;
  }

  for (const [k, v] of Object.entries(leftRow)) {
    merged[k] = v;
    merged[`${leftTableName}.${k}`] = v;
  }

  return merged;
}

/**
 * Builds virtual SQL tables (`workspace_files`, and `package_dependencies` if valid `package.json` exists)
 * from the active project's files.
 */
export function buildWorkspaceSqlTables(files: VirtualFile[]): SqlTable[] {
  const workspaceTables: SqlTable[] = [
    {
      name: "workspace_files",
      columns: [
        { name: "id", type: "INTEGER", isPk: true },
        { name: "path", type: "TEXT" },
        { name: "language", type: "TEXT" },
        { name: "size_bytes", type: "INTEGER" },
        { name: "is_user_created", type: "BOOLEAN" }
      ],
      rows: files.map((f, idx) => ({
        id: idx + 1,
        path: f.path,
        language: f.language || f.path.split(".").pop() || "txt",
        size_bytes: f.content ? f.content.length : 0,
        is_user_created: Boolean(f.isUserCreated)
      }))
    }
  ];

  const pkgFile = files.find((f) => f.path === "package.json");
  if (pkgFile && pkgFile.content) {
    try {
      const pkgJson = JSON.parse(pkgFile.content);
      const deps = { ...(pkgJson.dependencies || {}), ...(pkgJson.devDependencies || {}) };
      const depRows = Object.entries(deps).map(([name, ver], idx) => ({
        id: idx + 1,
        name,
        version: String(ver),
        is_dev: Boolean(pkgJson.devDependencies?.[name])
      }));

      workspaceTables.push({
        name: "package_dependencies",
        columns: [
          { name: "id", type: "INTEGER", isPk: true },
          { name: "name", type: "TEXT" },
          { name: "version", type: "TEXT" },
          { name: "is_dev", type: "BOOLEAN" }
        ],
        rows: depRows
      });
    } catch {}
  }

  return workspaceTables;
}
