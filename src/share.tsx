// The Share page in Together: link two phones so the prayer bulletin, reading
// plans and books (with their notes) show on both. The engine is src/sync/sync.ts.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Field, Label, Note, PageHead } from './components';
import { Rule } from './ornaments';
import { cleanCode, invitePartner, joinWithCode, setMyName, Sharing, showCode, stopSharing, useSharing } from './sync/sync';
import { colors, fonts } from './theme';

const WHAT = 'Our calendar, Our story (with photos), today’s moment, where you are (only when you tap Share), the prayer bulletin, Reading together and Books are shared. Your journal, names list and anything in the calendar marked “just me” stay on this phone only.';

/** One line for the Together page. */
export function sharingSummary(s: Sharing): string {
  switch (s.status) {
    case 'linked':
      return `Shared with ${s.partnerName || 'your partner'}${s.online ? '' : ' · offline for now'}`;
    case 'waiting':
      return 'Waiting for your partner to enter the code';
    case 'off':
      return 'Not switched on yet: everything stays on this phone';
    default:
      return 'Link your phones so you both see the same lists';
  }
}

function NameField({ s, name, setName, saveButton }: { s: Sharing; name: string; setName: (t: string) => void; saveButton?: boolean }) {
  const changed = name.trim() !== s.myName;
  return (
    <View>
      <Field value={name} onChange={setName} placeholder="Your first name" label="Your name, as your partner sees it" />
      {saveButton && changed ? <Button quiet text="Save name" onPress={() => setMyName(name)} disabled={s.busy} /> : null}
    </View>
  );
}

function Status({ s }: { s: Sharing }) {
  const line = !s.online ? 'Offline for now. Changes made here will be sent when this phone is back online.' : s.sending ? 'Sending your changes…' : 'Up to date.';
  return <Text style={st.status}>{line}</Text>;
}

export function SharePage() {
  const s = useSharing();
  const [mode, setMode] = useState<'start' | 'join'>('start');
  const [code, setCode] = useState('');
  const [confirmStop, setConfirmStop] = useState(false);
  const [name, setName] = useState(s.myName);
  useEffect(() => setName(s.myName), [s.myName]);

  return (
    <View>
      <PageHead label="Together" title="Share with your partner" sub="Two phones, one calendar, one story, one bulletin and one shelf of books." />
      <Rule />

      {s.status === 'off' ? (
        <View>
          <Body>Sharing between two phones is not switched on in this version of the app yet. Everything you write stays on this phone.</Body>
          <Note>{WHAT}</Note>
        </View>
      ) : null}

      {s.status === 'starting' ? <Body soft italic>Connecting…</Body> : null}

      {s.status === 'error' ? <Body>{s.problem ?? 'Sharing could not start.'} Your lists are still saved on this phone.</Body> : null}

      {s.status === 'linked' ? (
        <View>
          <Label color={colors.goldText}>Shared with {s.partnerName || 'your partner'}</Label>
          <Body>{WHAT}</Body>
          <Body>When either of you adds or changes something, it appears on the other phone within a few seconds.</Body>
          <Status s={s} />
        </View>
      ) : null}

      {s.status === 'waiting' && s.invite ? (
        <View>
          <Label>Your invite code</Label>
          <Text style={st.code} selectable accessibilityLabel={`Invite code ${s.invite.code.split('').join(' ')}`}>
            {showCode(s.invite.code)}
          </Text>
          <Body>On your partner's phone: open Together, then Share with your partner, tap “I have a code” and type this in.</Body>
          <Note>The code works once and lasts 24 hours. This page changes by itself when your partner has joined.</Note>
        </View>
      ) : null}

      {s.status === 'waiting' && !s.invite ? (
        <View>
          <Body>Your shared space is ready, but your partner has not joined yet.</Body>
          <View style={st.actions}><Button text="Make a new code" onPress={() => invitePartner()} disabled={s.busy} /></View>
        </View>
      ) : null}

      {s.status === 'unlinked' ? (
        <View>
          <Body>{WHAT}</Body>
          <View style={{ marginTop: 16 }}><NameField s={s} name={name} setName={setName} /></View>
          {mode === 'start' ? (
            <View style={st.actions}>
              <Button text="Invite my partner" onPress={() => invitePartner(name)} disabled={s.busy} />
              <Button quiet text="I have a code" onPress={() => setMode('join')} />
            </View>
          ) : (
            <View>
              <Field value={code} onChange={(t) => setCode(t.toUpperCase())} placeholder="ABCD-EFGH" label="Invite code from your partner" autoFocus />
              <View style={st.actions}>
                <Button text="Join" onPress={() => joinWithCode(code, name)} disabled={s.busy || cleanCode(code).length !== 8} />
                <Button quiet text="Cancel" onPress={() => setMode('start')} />
              </View>
            </View>
          )}
          <Note>Only one person makes the invite. Lists you have already started on either phone are combined.</Note>
        </View>
      ) : null}

      {s.busy ? <Note>One moment…</Note> : null}
      {s.problem && s.status !== 'error' ? <Text style={st.problem}>{s.problem}</Text> : null}

      {s.status === 'linked' || s.status === 'waiting' ? (
        <View style={{ marginTop: 28 }}>
          <Label>Your name</Label>
          <NameField s={s} name={name} setName={setName} saveButton />
          {confirmStop ? (
            <View>
              <Body>Stop sharing? Both phones keep everything shared so far, but new changes will no longer reach the other phone.</Body>
              <View style={st.actions}>
                <Button text="Stop sharing" onPress={() => { setConfirmStop(false); stopSharing(); }} disabled={s.busy} />
                <Button quiet text="Keep sharing" onPress={() => setConfirmStop(false)} />
              </View>
            </View>
          ) : (
            <Button quiet text="Stop sharing" onPress={() => setConfirmStop(true)} />
          )}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 },
  code: { fontFamily: fonts.caps, fontSize: 34, letterSpacing: 4, color: colors.goldBright, textAlign: 'center', marginVertical: 14 },
  status: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 10 },
  problem: { fontFamily: fonts.italic, fontSize: 16, lineHeight: 23, color: colors.ember, marginTop: 12 },
});
