import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missedNews } from './station-news.ts';

const story = (id: string) => ({ id, headline: `story ${id}` });
const stories = ['2027-01-04a', '2027-01-02b', '2027-01-02a', '2026-12-31b', '2026-12-31a'].map(story);
const ids = (seen: string | null, played = true, most?: number) => {
  const news = missedNews(stories, seen, played, most);
  return news && [news.lead.id, ...news.others.map((other) => other.id)];
};

test('someone who is up to date is left alone', () => {
  assert.equal(ids('2027-01-04a'), null);
});

test('one missed update is one story', () => {
  assert.deepEqual(ids('2027-01-02b'), ['2027-01-04a']);
});

test('several missed updates are one bulletin, newest first', () => {
  assert.deepEqual(ids('2026-12-31b'), ['2027-01-04a', '2027-01-02b', '2027-01-02a']);
});

test('two updates on one day are told apart', () => {
  assert.deepEqual(ids('2027-01-02a'), ['2027-01-04a', '2027-01-02b']);
});

test('a long absence does not fill the screen', () => {
  assert.deepEqual(ids(null), ['2027-01-04a', '2027-01-02b', '2027-01-02a', '2026-12-31b']);
  assert.deepEqual(ids(null, true, 1), ['2027-01-04a', '2027-01-02b']);
});

test('a brand-new player hears nothing, and the order of the list does not matter', () => {
  assert.equal(ids(null, false), null);
  assert.equal(missedNews([...stories].reverse(), '2027-01-02a', true)?.lead.id, '2027-01-04a');
});

test('a story that has since been dropped from the list still counts as seen', () => {
  assert.deepEqual(ids('2027-01-03a'), ['2027-01-04a']);
  assert.equal(missedNews([], null, true), null);
});
