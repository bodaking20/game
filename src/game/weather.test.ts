import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomerArrivalInterval,
  calculateShopMood,
  createInitialPersistentState,
} from './economy';
import {
  getWeatherShiftNotificationMessage,
  pickNextWeather,
  WEATHER_CONFIG,
  WEATHER_ORDER,
} from './weather';

test('weather configurations cover sunny, breeze, ramadan_night, and khamasin', () => {
  assert.deepEqual(WEATHER_ORDER, ['sunny', 'breeze', 'ramadan_night', 'khamasin']);
  assert.ok(WEATHER_CONFIG.ramadan_night.trafficMultiplier > WEATHER_CONFIG.sunny.trafficMultiplier);
  assert.ok(WEATHER_CONFIG.khamasin.trafficMultiplier < WEATHER_CONFIG.sunny.trafficMultiplier);
  assert.equal(WEATHER_CONFIG.ramadan_night.lighting.showRamadanDecor, true);
  assert.ok(getWeatherShiftNotificationMessage('ramadan_night').includes('رمضانية'));
});

test('weather directly impacts shop mood and customer arrival rate', () => {
  const state = createInitialPersistentState(1000);
  state.weather = 'sunny';
  const sunnyMood = calculateShopMood(state);
  const sunnyInterval = calculateCustomerArrivalInterval(state);

  state.weather = 'ramadan_night';
  const ramadanMood = calculateShopMood(state);
  const ramadanInterval = calculateCustomerArrivalInterval(state);

  state.weather = 'khamasin';
  const khamasinMood = calculateShopMood(state);
  const khamasinInterval = calculateCustomerArrivalInterval(state);

  assert.ok(ramadanMood > sunnyMood, 'Ramadan night should raise customer mood');
  assert.ok(khamasinMood < sunnyMood, 'Khamasin should lower customer mood');
  assert.ok(ramadanInterval < sunnyInterval, 'Ramadan night should attract customers faster');
  assert.ok(khamasinInterval > sunnyInterval, 'Khamasin should slow customer arrivals');
});

test('pickNextWeather selects evening/night atmospheres during late timeOfDay', () => {
  const nextNight = pickNextWeather('sunny', 0.78, () => 0.1);
  assert.equal(nextNight, 'ramadan_night');

  const nextMorning = pickNextWeather('ramadan_night', 0.15, () => 0.1);
  assert.equal(nextMorning, 'sunny');
});
