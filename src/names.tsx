// The traditional list of names to pray for: the living ("for health and
// salvation") and the departed ("for the repose of"). Stored on the device.

import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Body, Button, Chip, ChipRow, Field, Label, Note, PageHead } from './components';
import { Rule } from './ornaments';
import { KEYS, StoredRecord, useRecords, useStored } from './store';
import { colors, fonts } from './theme';

export type NameEntry = StoredRecord & { name: string; kind: 'living' | 'departed' };

const HEAD = { living: 'For health and salvation', departed: 'For the repose of' } as const;

export function useNames() {
  return useRecords<NameEntry>(KEYS.names);
}

export function useNamesInPrayer() {
  return useStored<boolean>(KEYS.namesInPrayer, false);
}

/** The names, set out to read through during prayer. */
export function NamesToPray({ large }: { large?: boolean }) {
  const { items } = useNames();
  const size = large ? 21 : 19;
  return (
    <View>
      {(['living', 'departed'] as const).map((k) => {
        const list = items.filter((x) => x.kind === k).reverse() /* in the order written */;
        if (!list.length) return null;
        return (
          <View key={k} style={{ marginTop: 14 }}>
            <Label color={k === 'living' ? colors.ember : colors.goldText}>{HEAD[k]}</Label>
            <Text style={[st.readNames, { fontSize: size, lineHeight: size * 1.6 }]}>{list.map((x) => x.name).join(',  ')}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Plain text of the names, for reading aloud. */
export function namesText(items: NameEntry[]): string {
  const part = (k: 'living' | 'departed') => {
    const l = items.filter((x) => x.kind === k).reverse().map((x) => x.name);
    return l.length ? `${k === 'living' ? 'Remember, O Lord, for health and salvation' : 'Remember, O Lord, for the repose of their souls'}: ${l.join(', ')}.` : '';
  };
  return [part('living'), part('departed')].filter(Boolean).join('\n');
}

export function NamesPage() {
  const { items, add, remove } = useNames();
  const [show, setShow] = useNamesInPrayer();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'living' | 'departed'>('living');
  const [confirm, setConfirm] = useState<string | null>(null);

  const save = () => {
    const n = name.trim();
    if (!n) return;
    add({ name: n, kind });
    setName('');
  };

  return (
    <View>
      <PageHead label="Remembrance" title="The names" sub="Those we carry in prayer: the living and the departed." />
      <Rule />

      {(['living', 'departed'] as const).map((k) => {
        const list = items.filter((x) => x.kind === k).reverse() /* in the order written */;
        return (
          <View key={k} style={{ marginBottom: 26 }}>
            <Label color={k === 'living' ? colors.ember : colors.goldText}>{HEAD[k]}</Label>
            {list.length ? (
              list.map((x) => (
                <View key={x.id} style={st.row}>
                  <Text style={st.name}>{x.name}</Text>
                  {confirm === x.id ? (
                    <View style={{ flexDirection: 'row' }}>
                      <Button quiet text="Keep" onPress={() => setConfirm(null)} />
                      <Button quiet text="Remove" onPress={() => { remove(x.id); setConfirm(null); }} />
                    </View>
                  ) : (
                    <Pressable onPress={() => setConfirm(x.id)} accessibilityRole="button" accessibilityLabel={`Remove ${x.name}`} style={st.remove}>
                      <Text style={st.removeText}>×</Text>
                    </Pressable>
                  )}
                </View>
              ))
            ) : (
              <Body soft italic>No names yet.</Body>
            )}
          </View>
        );
      })}

      <Label>Add a name</Label>
      <Field value={name} onChange={setName} placeholder="A Christian (baptismal) name" label="Name to add" />
      <ChipRow>
        <Chip text="Living" on={kind === 'living'} onPress={() => setKind('living')} />
        <Chip text="Departed" on={kind === 'departed'} onPress={() => setKind('departed')} />
      </ChipRow>
      <View style={{ marginTop: 8 }}>
        <Button text="Add" onPress={save} disabled={!name.trim()} />
      </View>
      <Note>By custom, write the Christian name given at baptism. Names stay in the order you write them, so clergy can be written first, with their rank.</Note>

      <Rule mark="diamond" />

      <View style={st.switchRow}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={st.switchTitle}>Remember the names in prayer</Text>
          <Text style={st.switchSub}>Show this list in the Prayer of the Hour on Today, and before sleep.</Text>
        </View>
        <Switch
          value={show}
          onValueChange={setShow}
          trackColor={{ true: colors.gold, false: colors.rule }}
          thumbColor={colors.cream}
          {...({ activeThumbColor: colors.cream } as object)}
          accessibilityLabel="Remember the names in prayer"
        />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.rule },
  name: { flex: 1, fontFamily: fonts.display, fontSize: 22, color: colors.cream },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontFamily: fonts.body, fontSize: 26, color: colors.gold },
  readNames: { fontFamily: fonts.display, color: colors.cream },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  switchTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.cream },
  switchSub: { fontFamily: fonts.italic, fontSize: 15, color: colors.creamSoft, marginTop: 2 },
});
