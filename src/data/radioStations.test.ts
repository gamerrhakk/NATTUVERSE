import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KERALA_RADIO_STATIONS,
  DEFAULT_RADIO_STATION_ID,
  getStationById,
  getAdjacentStationId,
  clampRadioVolume,
  getCurrentProgramTitle,
} from './radioStations';

test('Kerala radio catalog contains 5 unique traditional and folk stations', () => {
  assert.equal(KERALA_RADIO_STATIONS.length, 5);
  const ids = new Set(KERALA_RADIO_STATIONS.map((s) => s.id));
  const freqs = new Set(KERALA_RADIO_STATIONS.map((s) => `${s.frequency}-${s.band}`));
  assert.equal(ids.size, 5);
  assert.equal(freqs.size, 5);
  for (const station of KERALA_RADIO_STATIONS) {
    assert.ok(station.name.length > 0);
    assert.ok(station.nameMl.length > 0);
    assert.ok(station.programs.length >= 2);
    assert.ok(station.bpm >= 60 && station.bpm <= 140);
  }
});

test('getAdjacentStationId wraps cleanly forwards and backwards', () => {
  const first = KERALA_RADIO_STATIONS[0].id;
  const last = KERALA_RADIO_STATIONS[KERALA_RADIO_STATIONS.length - 1].id;
  assert.equal(getAdjacentStationId(last, 1), first);
  assert.equal(getAdjacentStationId(first, -1), last);
  assert.equal(getAdjacentStationId('non-existent', 1), KERALA_RADIO_STATIONS[1].id);
  assert.equal(getStationById(DEFAULT_RADIO_STATION_ID).id, DEFAULT_RADIO_STATION_ID);
});

test('clampRadioVolume enforces [0, 1] bounds and recovers from NaN', () => {
  assert.equal(clampRadioVolume(-0.4), 0);
  assert.equal(clampRadioVolume(1.5), 1);
  assert.equal(clampRadioVolume(0.426), 0.43);
  assert.equal(clampRadioVolume(Number.NaN), 0.65);
});

test('getCurrentProgramTitle cycles smoothly in English and Malayalam', () => {
  const station = KERALA_RADIO_STATIONS[0];
  const t0 = getCurrentProgramTitle(station, 0, 'en');
  const t1 = getCurrentProgramTitle(station, 30, 'en');
  const t0Ml = getCurrentProgramTitle(station, 0, 'ml');
  assert.notEqual(t0, t1);
  assert.notEqual(t0, t0Ml);
});
