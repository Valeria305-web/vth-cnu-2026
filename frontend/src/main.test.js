import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderRosterUI, isValidMatchResult, resolveHalUrl, prewarmCloudServices } from './main.js';

describe('HATEOAS UI Contract Tests (ua.cdu.edu.fotius.fspm.valorant)', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <div id="auth-box"></div>
            <div id="user-select"></div>
            <div id="roster-header"></div>
            <div id="agents-grid"></div>
            <div id="hateoas-actions"></div>
        `;
    });

    it('GIVEN Roster response WITH _links.lock_in THEN renders Lock In button in DOM', () => {
        const mockRoster = {
            id: "r-101", mapName: "Ascent", status: "DRAFT", members: [],
            _links: { lock_in: { href: "/api/v1/rosters/r-101/lock", method: "POST" } }
        };
        renderRosterUI(mockRoster);
        const lockBtn = document.getElementById('lock-btn');
        expect(lockBtn).not.toBeNull();
        expect(lockBtn.textContent).toBe('LOCK IN ROSTER');
    });

    it("GIVEN null roster with reason 'unauthenticated' THEN shows Not Logged In prompt and pulses auth-box", () => {
        renderRosterUI(null, 'unauthenticated');
        const header = document.getElementById('roster-header');
        expect(header.textContent).toMatch(/Not Logged In/i);
        const gotoBtn = document.getElementById('goto-login-btn');
        expect(gotoBtn).not.toBeNull();
        expect(document.getElementById('auth-box').className).toMatch(/animate-pulse/);
    });

    it("GIVEN null roster with reason 'error' THEN clears any pulse and shows no login prompt", () => {
        renderRosterUI(null, 'error');
        const header = document.getElementById('roster-header');
        expect(header.innerHTML).toBe('');
        expect(document.getElementById('auth-box').className).not.toMatch(/animate-pulse/);
    });

    it('GIVEN authenticated roster THEN clears auth-box pulse left over from a prior prompt', () => {
        renderRosterUI(null, 'unauthenticated');
        expect(document.getElementById('auth-box').className).toMatch(/animate-pulse/);
        const mockRoster = {
            id: "r-101", mapName: "Ascent", status: "DRAFT", members: [],
            _links: {}
        };
        renderRosterUI(mockRoster);
        expect(document.getElementById('auth-box').className).not.toMatch(/animate-pulse/);
    });

    it('GIVEN ARCHIVED roster THEN renders UNARCHIVE ROSTER button', () => {
        const mockRoster = {
            id: "r-101", mapName: "Ascent", status: "ARCHIVED", members: [],
            _links: { unarchive: { href: "/api/v1/rosters/r-101/unarchive", method: "POST" } }
        };
        renderRosterUI(mockRoster);
        const unarchiveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'UNARCHIVE ROSTER');
        expect(unarchiveBtn).not.toBeNull();
        expect(unarchiveBtn.className).toContain('bg-blue-600');
    });

    it('GIVEN DRAFT roster THEN does NOT render UNARCHIVE ROSTER button', () => {
        const mockRoster = {
            id: "r-101", mapName: "Ascent", status: "DRAFT", members: [],
            _links: {}
        };
        renderRosterUI(mockRoster);
        const unarchiveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'UNARCHIVE ROSTER');
        expect(unarchiveBtn).toBeUndefined();
    });

    it('GIVEN empty DRAFT roster (members: []) THEN renders 5 EMPTY slot placeholders', () => {
        const mockRoster = {
            id: "r-101", mapName: "Ascent", status: "DRAFT", members: [],
            _links: { self: { href: "/api/v1/rosters/r-101", method: "GET" } }
        };
        renderRosterUI(mockRoster);
        const grid = document.getElementById('agents-grid');
        expect(grid.innerHTML).toContain('SLOT #1 EMPTY');
        expect(grid.innerHTML).toContain('SLOT #5 EMPTY');
    });

    it('GIVEN roster response with MISSING members field (malformed) THEN does not crash and renders empty slots', () => {
        const malformedRoster = {
            id: "r-101", mapName: "Ascent", status: "DRAFT",
            _links: { self: { href: "/api/v1/rosters/r-101", method: "GET" } }
        };
        expect(() => renderRosterUI(malformedRoster)).not.toThrow();
        expect(document.getElementById('agents-grid').innerHTML).toContain('SLOT #1 EMPTY');
    });
});

describe('Match submission result validation (no false success card)', () => {
    it('GIVEN a well-formed result THEN it is valid', () => {
        expect(isValidMatchResult({ matchId: 'm-1', deltaRR: 17, tierStatus: 'MAINTAINED' })).toBe(true);
    });

    it('GIVEN negative deltaRR THEN still valid', () => {
        expect(isValidMatchResult({ deltaRR: -12, tierStatus: 'DEMOTE' })).toBe(true);
    });

    it('GIVEN error body (no deltaRR/tierStatus) THEN invalid -> must NOT render green', () => {
        const errorBody = { _embedded: { errors: [{ message: 'Roster must be LOCKED' }] } };
        expect(isValidMatchResult(errorBody)).toBe(false);
    });

    it('GIVEN deltaRR missing or non-numeric THEN invalid', () => {
        expect(isValidMatchResult({ tierStatus: 'MAINTAINED' })).toBe(false);
        expect(isValidMatchResult({ deltaRR: 'not-a-number', tierStatus: 'MAINTAINED' })).toBe(false);
        expect(isValidMatchResult({ deltaRR: NaN, tierStatus: 'MAINTAINED' })).toBe(false);
    });

    it('GIVEN null/undefined body THEN invalid', () => {
        expect(isValidMatchResult(null)).toBe(false);
        expect(isValidMatchResult(undefined)).toBe(false);
        expect(isValidMatchResult({})).toBe(false);
    });
});

describe('resolveHalUrl (follow links, never rebuild routes)', () => {
    it('GIVEN an absolute cross-service href THEN used verbatim (frontend need not know the host)', () => {
        expect(resolveHalUrl('http://analytics.internal/api/v1/matches/submit'))
            .toBe('http://analytics.internal/api/v1/matches/submit');
        expect(resolveHalUrl('https://svc.gcp.example/submit'))
            .toBe('https://svc.gcp.example/submit');
    });

    it('GIVEN a service-relative href THEN prefixed with the roster service base', () => {
        const out = resolveHalUrl('/api/v1/rosters/r-101/lock');
        expect(out.endsWith('/api/v1/rosters/r-101/lock')).toBe(true);
        expect(out).not.toBe('/api/v1/rosters/r-101/lock'); // something was prefixed
    });
});

describe('Captain transfer from HAL controls', () => {
    const self = { href: '/api/v1/rosters/r-test', method: 'GET' };
    const roster = {
        id: 'r-test', mapName: 'Ascent', status: 'DRAFT', captainId: 'p-001',
        members: [
            { slot: 1, playerId: 'p-001', agentKey: 'jett' },
            { slot: 2, playerId: 'p-002', agentKey: 'omen' }
        ],
        _links: { self, transfer_captain: { href: '/custom/transfer-action', method: 'PUT' } }
    };

    beforeEach(() => {
        document.body.innerHTML = '<div id="roster-header"></div><div id="agents-grid"></div><div id="hateoas-actions"></div>';
        localStorage.setItem('jwt_token', 'test-token');
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        localStorage.clear();
    });

    async function submit() {
        renderRosterUI(roster);
        const select = document.getElementById('captain-target');
        select.value = 'p-002';
        select.onchange();
        expect(document.getElementById('transfer-captain-btn').disabled).toBe(false);
        await document.getElementById('captain-transfer-form').onsubmit({ preventDefault() {} });
    }

    it('only renders the action if the server exposes a transfer link', () => {
        renderRosterUI({ ...roster, _links: { self } });
        expect(document.getElementById('captain-transfer-form')).toBeNull();
    });

    it('on 200 follows the self link and removes the former captain action', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce({ ok: true, status: 200 })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ ...roster, captainId: 'p-002', _links: { self } })
            });
        vi.stubGlobal('fetch', fetchMock);
        await submit();
        expect(fetchMock).toHaveBeenNthCalledWith(1, resolveHalUrl('/custom/transfer-action'),
            expect.objectContaining({
                method: 'PUT',
                headers: expect.objectContaining({ 'X-Player-Id': 'p-001', 'Authorization': 'Bearer test-token' }),
                body: JSON.stringify({ newCaptainId: 'p-002' })
            }));
        expect(fetchMock).toHaveBeenNthCalledWith(2, resolveHalUrl(self.href),
            expect.not.objectContaining({ method: 'PUT' }));
        expect(document.getElementById('captain-transfer-form')).toBeNull();
    });

    it.each([[400, /invalid/i], [403, /current captain/i], [404, /no longer exists/i], [409, /locked/i]])(
        'on %i shows an error without refreshing or changing roster permissions', async (status, message) => {
            const fetchMock = vi.fn().mockResolvedValue({ ok: false, status });
            vi.stubGlobal('fetch', fetchMock);
            await submit();
            expect(fetchMock).toHaveBeenCalledTimes(1);
            expect(document.querySelector('[role="alert"]').textContent).toMatch(message);
            expect(document.getElementById('transfer-captain-btn').disabled).toBe(false);
        });
});

describe('Health prewarming', () => {
    it('uses canonical paths for all real service URLs and tolerates a failed probe', async () => {
        const request = vi.fn().mockResolvedValue({ ok: true, status: 200 })
            .mockResolvedValueOnce({ ok: false, status: 503 });
        const result = await prewarmCloudServices(['https://roster/', 'https://analytics', 'https://rank', 'mock'], request);
        expect(request.mock.calls.map(([url]) => url)).toEqual([
            'https://roster/api/v1/health', 'https://analytics/api/v1/health', 'https://rank/api/v1/health'
        ]);
        expect(result.map(check => check.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
    });
});
