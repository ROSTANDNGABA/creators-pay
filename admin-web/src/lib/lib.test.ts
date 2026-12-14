import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';
import { formatXaf } from './format';
import { canAccess, homeFor, NAV, parseRole } from './roles';
import { buildQueryString, parseTableQuery, rangeFor } from './table';

describe('rôles et accès', () => {
  it('parseRole n’accepte que les rôles d’administration', () => {
    expect(parseRole('admin')).toBe('admin');
    expect(parseRole('user')).toBeNull();
    expect(parseRole(undefined)).toBeNull();
    expect(parseRole('ADMIN')).toBeNull();
  });
  it('un utilisateur sans rôle n’accède à rien', () => {
    expect(canAccess(null, '/')).toBe(false);
    expect(canAccess(null, '/payouts')).toBe(false);
  });
  it('admin accède à tout', () => {
    for (const n of NAV) expect(canAccess('admin', n.href)).toBe(true);
  });
  it('finance : transactions, retraits, tableau de bord ; pas de paramètres ni d’audit', () => {
    expect(canAccess('finance', '/')).toBe(true);
    expect(canAccess('finance', '/payouts')).toBe(true);
    expect(canAccess('finance', '/transactions')).toBe(true);
    expect(canAccess('finance', '/settings')).toBe(false);
    expect(canAccess('finance', '/audit')).toBe(false);
    expect(canAccess('finance', '/creators')).toBe(false);
    expect(canAccess('finance', '/api/export/payments')).toBe(true);
    expect(canAccess('finance', '/api/export/audit')).toBe(false);
  });
  it('support : créateurs et contenus seulement', () => {
    expect(canAccess('support', '/creators')).toBe(true);
    expect(canAccess('support', '/contents')).toBe(true);
    expect(canAccess('support', '/payouts')).toBe(false);
    expect(canAccess('support', '/')).toBe(false);
    expect(homeFor('support')).toBe('/creators');
    expect(homeFor('finance')).toBe('/');
  });
  it('les sous-chemins héritent des droits de leur section', () => {
    expect(canAccess('support', '/creators/abc')).toBe(true);
    expect(canAccess('support', '/payouts/abc')).toBe(false);
  });
});

describe('tableaux côté serveur', () => {
  it('valide tri, page et nettoie la recherche', () => {
    const q = parseTableQuery({ page: '3', sort: 'created_at', dir: 'asc', q: 'a%b,c(d)*', status: 'pending' }, ['created_at'], 'created_at');
    expect(q).toEqual({ page: 3, sort: 'created_at', dir: 'asc', q: 'a b c d', status: 'pending' });
  });
  it('rejette les colonnes de tri inconnues (injection) et les pages absurdes', () => {
    const q = parseTableQuery({ sort: 'id; drop table x', page: '-4', dir: 'zz', status: 'pending;--' }, ['created_at'], 'created_at');
    expect(q.sort).toBe('created_at');
    expect(q.page).toBe(1);
    expect(q.dir).toBe('desc');
    expect(q.status).toBe('pending');
  });
  it('plage de pagination', () => {
    expect(rangeFor(1)).toEqual([0, 19]);
    expect(rangeFor(3)).toEqual([40, 59]);
  });
  it('buildQueryString omet les valeurs vides et la page 1', () => {
    expect(buildQueryString({ q: '', page: 1, sort: 'a' }, { dir: 'asc' })).toBe('?sort=a&dir=asc');
    expect(buildQueryString({}, {})).toBe('');
  });
});

describe('export CSV', () => {
  it('échappe guillemets, virgules et sauts de ligne', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('dit "oui"')).toBe('"dit ""oui"""');
    expect(csvCell('l1\nl2')).toBe('"l1\nl2"');
    expect(csvCell(null)).toBe('');
  });
  it('neutralise les formules Excel', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+33')).toBe("'+33");
    expect(csvCell('@cmd')).toBe("'@cmd");
  });
  it('génère en-têtes et lignes', () => {
    const csv = toCsv([{ a: 1, b: 'x' }, { a: 2, b: 'y,z' }], ['a', 'b']);
    expect(csv).toBe('﻿a,b\r\n1,x\r\n2,"y,z"\r\n');
  });
});

describe('formats', () => {
  it('XAF', () => {
    expect(formatXaf(4250)).toBe('4 250 XAF');
    expect(formatXaf(-1000)).toBe('-1 000 XAF');
    expect(formatXaf(null)).toBe('0 XAF');
  });
});
