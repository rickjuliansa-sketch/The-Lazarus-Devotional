// Together → Where we are: share where you are with a tap. Nothing is shared
// in the background: only when you tap, or while this page stays open with
// "Keep it updated" on. A shared place is taken away after 12 hours.

import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { BackButton, Body, Button, Label, Note, PageHead } from '../components';
import { Rule } from '../ornaments';
import { useSharing } from '../sync/sync';
import { colors, fonts } from '../theme';
import { SharedLocation, shareMyLocation, stopSharingLocation, useLocations } from './data';
import { madeByMe } from './model';
import { SwitchRow } from './ui';

const geo = Platform.OS === 'web' && typeof navigator !== 'undefined' && 'geolocation' in navigator ? navigator.geolocation : null;

export const locationSupported = !!geo;

function ago(iso: string, now: number): string {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
}

/** Straight-line distance in km. */
function km(a: SharedLocation, b: SharedLocation): number {
  const r = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

function mapLink(l: SharedLocation): string {
  return `https://www.google.com/maps/search/?api=1&query=${l.lat.toFixed(5)},${l.lon.toFixed(5)}`;
}

function describeError(e: GeolocationPositionError): string {
  if (e.code === 1) return 'Location is turned off for this app. You can allow it in your phone’s settings (for Safari or the home-screen app).';
  if (e.code === 3) return 'Finding where you are took too long. Try again outside or near a window.';
  return 'Your phone could not find where you are just now.';
}

export function locationSummary(list: SharedLocation[], me: string | null, partner: string | null): string {
  const theirs = list.find((l) => !madeByMe(l, me));
  if (theirs) return `${partner || 'Your partner'} shared where they are · ${ago(theirs.at, Date.now())}`;
  return 'Share where you are with a tap';
}

export function WhereWeAre({ exit }: { exit: () => void }) {
  const sharing = useSharing();
  const { items } = useLocations();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(Date.now());
  const lastSent = useRef(0);
  const partner = sharing.partnerName || 'Your partner';

  const mine = items.find((l) => madeByMe(l, sharing.me));
  const theirs = items.find((l) => !madeByMe(l, sharing.me));

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const send = (p: GeolocationPosition) => {
    lastSent.current = Date.now();
    return shareMyLocation({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) });
  };

  const shareNow = () => {
    if (!geo) return;
    setBusy(true);
    setProblem(null);
    geo.getCurrentPosition(
      async (p) => { await send(p); setBusy(false); },
      (e) => { setProblem(describeError(e)); setBusy(false); },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 },
    );
  };

  // "Keep it updated": while this page is open, send at most every two minutes.
  useEffect(() => {
    if (!live || !geo) return;
    const id = geo.watchPosition(
      (p) => { if (Date.now() - lastSent.current > 120_000) send(p); },
      (e) => { setProblem(describeError(e)); setLive(false); },
      { enableHighAccuracy: true, maximumAge: 60_000 },
    );
    return () => geo.clearWatch(id);
  }, [live]);

  return (
    <View>
      <BackButton text="Together" onPress={exit} />
      <View style={{ marginTop: 10 }}><PageHead label="Together" title="Where we are" sub="Share where you are with a tap: on the way, arrived, or just so the other knows." /></View>
      <Rule spacing={20} />

      {sharing.status !== 'linked' ? <Body soft>This needs your phones to be linked (Together → Share with your partner).</Body> : null}

      <Label>{partner}</Label>
      {theirs ? (
        <View>
          <Body>Shared {ago(theirs.at, now)}{theirs.accuracy > 200 ? ` (rough, within about ${Math.round(theirs.accuracy / 100) / 10} km)` : ''}.</Body>
          {mine ? <Body soft>About {formatKm(km(mine, theirs))} from where you last shared.</Body> : null}
          <View style={st.actions}><Button text="Open in Maps" onPress={() => Linking.openURL(mapLink(theirs))} /></View>
        </View>
      ) : (
        <Body soft italic>Nothing shared right now.</Body>
      )}

      <Rule mark="diamond" spacing={22} />
      <Label>You</Label>
      {!geo ? <Body soft>Sharing your place works in the web app for now.</Body> : (
        <View>
          {mine ? <Body>You shared where you are {ago(mine.at, now)}.</Body> : <Body soft>You are not sharing where you are.</Body>}
          <View style={st.actions}>
            <Button text={busy ? 'Finding you…' : mine ? 'Update where I am' : 'Share where I am now'} onPress={shareNow} disabled={busy || sharing.status !== 'linked'} />
            {mine ? <Button quiet text="Stop showing it" onPress={() => { setLive(false); stopSharingLocation(); }} /> : null}
          </View>
          <SwitchRow title="Keep it updated while this page is open" detail="Handy on the way to meet. Stops when you leave this page or close the app." value={live} onChange={(v) => { setLive(v); if (v) shareNow(); }} />
          {problem ? <Text style={st.problem}>{problem}</Text> : null}
        </View>
      )}
      <Note>Your place is shared only when you tap, never in the background, and it is taken away after 12 hours. Only the two of you can see it.</Note>
    </View>
  );
}

function formatKm(d: number): string {
  if (d < 1) return `${Math.round(d * 1000 / 50) * 50} m`;
  if (d < 20) return `${d.toFixed(1)} km`;
  return `${Math.round(d)} km`;
}

const st = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 6 },
  problem: { fontFamily: fonts.italic, fontSize: 15, color: colors.ember, marginTop: 8 },
});
