import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
  REPORT_TARGET_LABEL,
  type ReportReason,
  type ReportTargetType,
} from '@sinc/shared';
import { AppText, Button, FormError, TextField } from '@/components/ui';
import { textStyle, useTheme } from '@/theme';
import { useAuth } from './AuthProvider';
import { blockMember, submitReport } from '@/features/moderation';

export interface ModerationTarget {
  type: ReportTargetType;
  id: string;
  authorId?: string | null;
  authorName?: string | null;
}

interface ModerationApi {
  /** Opens the report sheet for a piece of content. */
  report: (target: ModerationTarget) => void;
  /** Asks for confirmation, then blocks the member. */
  block: (memberId: string, name?: string | null) => void;
  /** Long-press / overflow menu: Report, Block, Cancel. */
  openMenu: (target: ModerationTarget) => void;
}

const Ctx = createContext<ModerationApi | null>(null);

export function useModeration(): ModerationApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useModeration must be used inside ModerationProvider');
  return ctx;
}

export function ModerationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [target, setTarget] = useState<ModerationTarget | null>(null);

  const block = useCallback(
    (memberId: string, name?: string | null) => {
      if (!user || memberId === user.id) return;
      const who = name || 'this member';
      Alert.alert(
        `Block ${who}?`,
        'They will not be able to message you or see your content, and you will not see theirs. They are not notified.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Block',
            style: 'destructive',
            onPress: async () => {
              const res = await blockMember(user.id, memberId);
              if (!res.ok) return Alert.alert('Not blocked', res.error);
              await qc.invalidateQueries();
              Alert.alert('Blocked', `You will no longer see content from ${who}.`);
            },
          },
        ],
      );
    },
    [user, qc],
  );

  const openMenu = useCallback(
    (t: ModerationTarget) => {
      if (!user || t.authorId === user.id) return;
      const noun = REPORT_TARGET_LABEL[t.type];
      const buttons: Parameters<typeof Alert.alert>[2] = [{ text: `Report ${noun}`, onPress: () => setTarget(t) }];
      if (t.authorId) buttons.push({ text: `Block ${t.authorName || 'member'}`, style: 'destructive', onPress: () => block(t.authorId!, t.authorName) });
      buttons.push({ text: 'Cancel', style: 'cancel' });
      Alert.alert(t.authorName ? `${noun[0].toUpperCase()}${noun.slice(1)} by ${t.authorName}` : 'Options', undefined, buttons);
    },
    [user, block],
  );

  const api = useMemo<ModerationApi>(() => ({ report: setTarget, block, openMenu }), [block, openMenu]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <ReportSheet target={target} onClose={() => setTarget(null)} onBlock={block} />
    </Ctx.Provider>
  );
}

function ReportSheet({ target, onClose, onBlock }: { target: ModerationTarget | null; onClose: () => void; onBlock: (id: string, name?: string | null) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const reset = () => {
    setReason(null);
    setDetails('');
    setError(null);
    setDone(false);
    setBusy(false);
  };
  const close = () => {
    onClose();
    reset();
  };

  const submit = async () => {
    if (!target || !reason) return;
    setBusy(true);
    setError(null);
    const res = await submitReport({ target_type: target.type, target_id: target.id, reason, details: details.trim() || undefined });
    setBusy(false);
    if (res.ok) setDone(true);
    else setError(res.error);
  };

  const noun = target ? REPORT_TARGET_LABEL[target.type] : 'content';

  return (
    <Modal visible={!!target} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: t.c.bgApp, paddingBottom: insets.bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: t.space[4], borderBottomWidth: 1, borderBottomColor: t.c.borderSubtle }}>
          <AppText variant="title3" accessibilityRole="header">{done ? 'Report sent' : `Report ${noun}`}</AppText>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={{ minWidth: t.touch.min, minHeight: t.touch.min, alignItems: 'flex-end', justifyContent: 'center' }}>
            <Ionicons name="close" size={24} color={t.c.textSecondary} />
          </Pressable>
        </View>

        {done ? (
          <View style={{ padding: t.space[4], gap: t.space[4] }}>
            <View style={{ flexDirection: 'row', gap: t.space[3], alignItems: 'flex-start' }}>
              <Ionicons name="checkmark-circle" size={28} color={t.c.success} />
              <AppText variant="body" tone="secondary" style={{ flex: 1 }}>
                Thanks for letting us know. Our team reviews reports within 24 hours, and the member is not told who reported them.
              </AppText>
            </View>
            {target?.authorId ? (
              <Button title={`Block ${target.authorName || 'this member'}`} variant="secondary" icon="ban-outline" onPress={() => { const a = target; close(); onBlock(a.authorId!, a.authorName); }} />
            ) : null}
            <Button title="Done" onPress={close} />
          </View>
        ) : (
          <>
            <ScrollView contentContainerStyle={{ padding: t.space[4], gap: t.space[2] }} keyboardShouldPersistTaps="handled">
              <AppText variant="footnote" tone="secondary" style={{ marginBottom: t.space[2] }}>
                Why are you reporting this {noun}? Reports are confidential.
              </AppText>
              <View accessibilityRole="radiogroup" style={{ gap: t.space[2] }}>
                {REPORT_REASONS.map((r) => {
                  const selected = reason === r.value;
                  return (
                    <Pressable
                      key={r.value}
                      onPress={() => setReason(r.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`${r.label}. ${r.hint}`}
                      style={{
                        flexDirection: 'row',
                        gap: t.space[3],
                        alignItems: 'center',
                        minHeight: t.touch.comfortable,
                        padding: t.space[3],
                        borderRadius: t.radius.md,
                        borderWidth: 1,
                        borderColor: selected ? t.c.brand : t.c.borderSubtle,
                        backgroundColor: selected ? t.c.brandSurface : t.c.bgCard,
                      }}
                    >
                      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? t.c.brand : t.c.textMuted} />
                      <View style={{ flex: 1 }}>
                        <AppText variant="bodyStrong">{r.label}</AppText>
                        <AppText variant="footnote" tone="muted">{r.hint}</AppText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ marginTop: t.space[3] }}>
                <TextField
                  label={`Details ${reason === 'other' ? '(required)' : '(optional)'}`}
                  value={details}
                  onChangeText={setDetails}
                  multiline
                  maxLength={REPORT_DETAILS_MAX_LENGTH}
                  placeholder="Anything that helps us understand the problem"
                  style={{ minHeight: 80, textAlignVertical: 'top', ...textStyle('body') }}
                  hint={`${details.length}/${REPORT_DETAILS_MAX_LENGTH}`}
                />
              </View>
              {error ? <FormError message={error} /> : null}
            </ScrollView>
            <View style={{ padding: t.space[4], borderTopWidth: 1, borderTopColor: t.c.borderSubtle }}>
              <Button title="Submit report" variant="danger" loading={busy} disabled={!reason || busy} onPress={submit} />
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
