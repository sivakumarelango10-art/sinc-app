import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BIO_MAX_LENGTH,
  DOMAINS,
  DOMAINS_MAX,
  PROFESSION_TYPES,
  SKILL_MAX_LENGTH,
  SKILLS_MAX,
  SKILLS_REQUIRED,
  fieldErrors,
  profileCompletion,
  profileDetailsSchema,
  type CompletionSection,
} from '@sinc/shared';
import { AppText, Avatar, Button, Chip, ErrorState, FormError, LoadingState, PressableScale, TextField } from '@/components/ui';
import { fetchProfile, updateProfileDetails, type FullProfile } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { contentFrame, fonts, useTheme } from '@/theme';

type Form = {
  name: string;
  headline: string;
  bio: string;
  profession_type: string;
  location_city: string;
  location_state: string;
  location_country: string;
  skills: string[];
  domains: string[];
  portfolio_url: string;
  github_url: string;
  linkedin_url: string;
};

function toForm(p: FullProfile | null): Form {
  return {
    name: p?.name ?? '',
    headline: p?.role && p.role !== 'Member' ? p.role : '',
    bio: p?.bio ?? '',
    profession_type: p?.profession_type ?? '',
    location_city: p?.location_city ?? '',
    location_state: p?.location_state ?? '',
    location_country: p?.location_country ?? '',
    skills: p?.skills ?? [],
    domains: (p?.domains ?? []).filter((d) => DOMAINS.some((x) => x.id === d)),
    portfolio_url: p?.portfolio_url ?? '',
    github_url: p?.github_url ?? '',
    linkedin_url: p?.linkedin_url ?? '',
  };
}

function SectionTitle({ title, required, done, hint }: { title: string; required: boolean; done: boolean; hint?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2] }}>
        <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={done ? t.c.success : t.c.textMuted} />
        <AppText variant="title3" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </AppText>
        <View style={{ paddingHorizontal: t.space[2], paddingVertical: 2, borderRadius: t.radius.full, backgroundColor: required ? t.c.brandSurface : t.c.bgSurfaceSecondary }}>
          <AppText variant="caption" style={{ fontFamily: fonts.semibold, color: required ? t.x.accent : t.c.textSecondary }}>
            {required ? 'Required' : 'Optional'}
          </AppText>
        </View>
      </View>
      {hint ? (
        <AppText variant="footnote" tone="muted" style={{ marginLeft: 26 }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

function Section({ children, onLayout }: { children: React.ReactNode; onLayout?: (y: number) => void }) {
  const t = useTheme();
  return (
    <View
      onLayout={(e) => onLayout?.(e.nativeEvent.layout.y)}
      style={{ gap: t.space[4], padding: t.space[4], borderRadius: t.radius.xl, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.x.hairline }}
    >
      {children}
    </View>
  );
}

export default function EditProfile() {
  const t = useTheme();
  const { section } = useLocalSearchParams<{ section?: CompletionSection }>();
  const { user, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const profile = useQuery({ queryKey: ['profile', user?.id], queryFn: () => fetchProfile(user!.id), enabled: !!user });
  const [form, setForm] = useState<Form | null>(null);
  const [skillDraft, setSkillDraft] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const scroll = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Partial<Record<CompletionSection, number>>>({});
  const scrolled = useRef(false);

  useEffect(() => {
    if (profile.data !== undefined && form === null) setForm(toForm(profile.data));
  }, [profile.data, form]);

  const at = (key: CompletionSection) => (y: number) => {
    offsets.current[key] = y;
    if (!scrolled.current && section === key) {
      scrolled.current = true;
      setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: true }), 250);
    }
  };

  const save = useMutation({
    mutationFn: (v: Form) =>
      updateProfileDetails(user!.id, {
        name: v.name.trim(),
        role: v.headline.trim(),
        bio: v.bio.trim() || null,
        profession_type: v.profession_type,
        location_city: v.location_city.trim(),
        location_state: v.location_state.trim() || null,
        location_country: v.location_country.trim(),
        skills: v.skills,
        domains: v.domains,
        portfolio_url: v.portfolio_url.trim() || null,
        github_url: v.github_url.trim() || null,
        linkedin_url: v.linkedin_url.trim() || null,
      }),
    onSuccess: async () => {
      await refreshProfile();
      qc.invalidateQueries({ queryKey: ['profile', user!.id] });
      if (router.canGoBack()) router.back();
      else router.replace('/');
    },
  });

  if (profile.isPending || (!form && !profile.isError)) return <LoadingState label="Loading your profile" />;
  if (profile.isError || !form) return <ErrorState message={friendlyError(profile.error)} onRetry={() => profile.refetch()} />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => (f ? { ...f, [k]: v } : f));
    if (errors[k]) setErrors(({ [k]: _cleared, ...rest }) => rest);
  };
  const completion = profileCompletion({
    name: form.name,
    role: form.headline,
    bio: form.bio,
    avatar_url: profile.data?.avatar_url,
    profession_type: form.profession_type,
    location_city: form.location_city,
    location_country: form.location_country,
    skills: form.skills,
    domains: form.domains,
    portfolio_url: form.portfolio_url,
    github_url: form.github_url,
    linkedin_url: form.linkedin_url,
  });
  const done = (k: CompletionSection) => completion.steps.find((s) => s.key === k)?.done ?? false;

  const addSkill = () => {
    const parts = skillDraft
      .split(',')
      .map((s) => s.trim().slice(0, SKILL_MAX_LENGTH))
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...form.skills];
    for (const p of parts) if (!next.some((s) => s.toLowerCase() === p.toLowerCase()) && next.length < SKILLS_MAX) next.push(p);
    set('skills', next);
    setSkillDraft('');
  };
  const toggleDomain = (id: string) =>
    set('domains', form.domains.includes(id) ? form.domains.filter((d) => d !== id) : form.domains.length >= DOMAINS_MAX ? form.domains : [...form.domains, id]);

  const submit = () => {
    const parsed = profileDetailsSchema.safeParse(form);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setErrors(errs);
      const order: [string, CompletionSection][] = [
        ['name', 'basics'],
        ['headline', 'basics'],
        ['profession_type', 'profession'],
        ['location_city', 'location'],
        ['location_country', 'location'],
        ['skills', 'skills'],
        ['domains', 'domains'],
        ['bio', 'bio'],
        ['portfolio_url', 'links'],
        ['github_url', 'links'],
        ['linkedin_url', 'links'],
      ];
      const first = order.find(([f]) => errs[f])?.[1];
      const y = first ? offsets.current[first] : undefined;
      if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      return;
    }
    setErrors({});
    save.mutate(form);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[4], paddingBottom: t.space[12] }}>
        <View style={{ gap: t.space[3], padding: t.space[4], borderRadius: t.radius.xl, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.x.hairline }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}>
            <Avatar uri={profile.data?.avatar_url} name={form.name || profile.data?.name} size={52} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="title3" numberOfLines={1}>
                {form.name.trim() || 'Your name'}
              </AppText>
              <AppText variant="footnote" tone="secondary" numberOfLines={1}>
                {form.headline.trim() || 'Your headline'}
              </AppText>
            </View>
            <AppText variant="title2" tone="brand" style={{ fontVariant: ['tabular-nums'] }}>
              {completion.pct}%
            </AppText>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.c.bgSurfaceSecondary, overflow: 'hidden' }}>
            <View style={{ width: `${completion.pct}%`, height: '100%', borderRadius: 3, backgroundColor: t.c.brand }} />
          </View>
          <AppText variant="footnote" tone="muted">
            Fields marked Required complete your profile. Optional ones make it stronger.
          </AppText>
        </View>

        <FormError message={save.isError ? friendlyError(save.error) : Object.keys(errors).length ? 'Some required fields need attention.' : null} />

        <Section onLayout={at('basics')}>
          <SectionTitle title="Basics" required done={done('basics')} />
          <TextField label="Name" icon="person-outline" value={form.name} onChangeText={(v) => set('name', v)} error={errors.name} autoComplete="name" />
          <TextField
            label="Headline"
            icon="briefcase-outline"
            value={form.headline}
            onChangeText={(v) => set('headline', v)}
            error={errors.headline}
            placeholder="e.g. Product designer at Kestrel Labs"
            hint="One line about what you do."
          />
        </Section>

        <Section onLayout={at('profession')}>
          <SectionTitle title="Profession" required done={done('profession')} hint="What best describes you right now?" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
            {PROFESSION_TYPES.map((p) => (
              <Chip key={p.id} label={p.label} selected={form.profession_type === p.id} onPress={() => set('profession_type', p.id)} />
            ))}
          </View>
          {errors.profession_type ? (
            <AppText variant="footnote" tone="danger">
              {errors.profession_type}
            </AppText>
          ) : null}
        </Section>

        <Section onLayout={at('location')}>
          <SectionTitle title="Location" required done={done('location')} hint="Shown to your followers. You can change who sees it in Settings on the website." />
          <TextField label="City" icon="location-outline" value={form.location_city} onChangeText={(v) => set('location_city', v)} error={errors.location_city} autoComplete="postal-address-locality" placeholder="e.g. Chennai" />
          <TextField label="State or region (optional)" value={form.location_state} onChangeText={(v) => set('location_state', v)} error={errors.location_state} autoComplete="postal-address-region" />
          <TextField label="Country" icon="globe-outline" value={form.location_country} onChangeText={(v) => set('location_country', v)} error={errors.location_country} autoComplete="postal-address-country" placeholder="e.g. India" />
        </Section>

        <Section onLayout={at('skills')}>
          <SectionTitle title="Skills & expertise" required done={done('skills')} hint={`Add at least ${SKILLS_REQUIRED}. Separate several with commas.`} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.space[2] }}>
            <View style={{ flex: 1 }}>
              <TextField
                label="Add a skill"
                icon="sparkles-outline"
                value={skillDraft}
                onChangeText={setSkillDraft}
                onSubmitEditing={addSkill}
                returnKeyType="done"
                blurOnSubmit={false}
                placeholder="e.g. React Native, Figma"
                maxLength={200}
              />
            </View>
            <Button title="Add" size="sm" variant="secondary" onPress={addSkill} disabled={!skillDraft.trim()} style={{ marginBottom: 6 }} />
          </View>
          {form.skills.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
              {form.skills.map((s) => (
                <PressableScale
                  key={s}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${s}`}
                  onPress={() => set('skills', form.skills.filter((x) => x !== s))}
                  bg={t.c.bgSurfaceSecondary}
                  pressedBg={t.c.bgCardHover}
                  scaleTo={0.95}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: t.space[3], paddingRight: t.space[2], height: 34, borderRadius: t.radius.full }}
                >
                  <AppText variant="footnote" tone="secondary">
                    {s}
                  </AppText>
                  <Ionicons name="close" size={14} color={t.c.textMuted} />
                </PressableScale>
              ))}
            </View>
          ) : null}
          <AppText variant="footnote" tone={errors.skills ? 'danger' : 'muted'}>
            {errors.skills ?? `${form.skills.length} of ${SKILLS_MAX}`}
          </AppText>
        </Section>

        <Section onLayout={at('domains')}>
          <SectionTitle title="Domains" required done={done('domains')} hint={`The communities you care about. Pick 1 to ${DOMAINS_MAX}.`} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
            {DOMAINS.map((d) => (
              <Chip key={d.id} label={d.name} selected={form.domains.includes(d.id)} onPress={() => toggleDomain(d.id)} />
            ))}
          </View>
          {errors.domains ? (
            <AppText variant="footnote" tone="danger">
              {errors.domains}
            </AppText>
          ) : null}
        </Section>

        <Section onLayout={at('bio')}>
          <SectionTitle title="About you" required={false} done={done('bio')} />
          <TextField
            label="Bio"
            value={form.bio}
            onChangeText={(v) => set('bio', v)}
            error={errors.bio}
            multiline
            maxLength={BIO_MAX_LENGTH}
            hint={`${form.bio.length} / ${BIO_MAX_LENGTH}`}
            placeholder="What are you working on, and what would you like to talk about?"
            style={{ minHeight: 110, textAlignVertical: 'top' }}
          />
        </Section>

        <Section onLayout={at('links')}>
          <SectionTitle title="Portfolio & links" required={false} done={done('links')} hint="Full links, starting with https://" />
          <TextField label="Portfolio or website" icon="link-outline" value={form.portfolio_url} onChangeText={(v) => set('portfolio_url', v)} error={errors.portfolio_url} autoCapitalize="none" keyboardType="url" autoComplete="url" placeholder="https://" />
          <TextField label="GitHub" icon="logo-github" value={form.github_url} onChangeText={(v) => set('github_url', v)} error={errors.github_url} autoCapitalize="none" keyboardType="url" placeholder="https://github.com/…" />
          <TextField label="LinkedIn" icon="logo-linkedin" value={form.linkedin_url} onChangeText={(v) => set('linkedin_url', v)} error={errors.linkedin_url} autoCapitalize="none" keyboardType="url" placeholder="https://linkedin.com/in/…" />
        </Section>

        <View onLayout={(e) => at('photo')(e.nativeEvent.layout.y)} style={{ flexDirection: 'row', gap: t.space[2], alignItems: 'center', paddingHorizontal: t.space[1] }}>
          <Ionicons name={done('photo') ? 'checkmark-circle' : 'image-outline'} size={18} color={done('photo') ? t.c.success : t.c.textMuted} />
          <AppText variant="footnote" tone="muted" style={{ flex: 1 }}>
            Profile photo (optional) is added on the SINC website for now.
          </AppText>
        </View>

        <Button title="Save profile" size="lg" onPress={submit} loading={save.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
