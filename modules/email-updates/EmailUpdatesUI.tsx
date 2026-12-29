/**
 * Optional email updates card and Settings form. Shared module (modules/email-updates).
 * Minimal layout: one line of copy, one email field, a consent line, Subscribe and Not now.
 */
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { EMAIL_COPY, SUBSTACK_BASE, isValidEmail, subscribeByEmail, subscribeFallbackUrl, type FetchLike, type SubscribeOutcome } from './emailUpdates';

export interface EmailPalette {
  card: string;
  text: string;
  sub: string;
  border: string;
  accent: string;
  accentText: string;
  field: string;
  error: string;
  good: string;
}

export interface EmailFormProps {
  palette: EmailPalette;
  subscribed: boolean;
  browserPending?: boolean;
  placement: 'card' | 'settings';
  fetchFn?: FetchLike;
  openFallback: (url: string) => Promise<boolean>;
  onOutcome: (outcome: SubscribeOutcome) => void;
  onConfirmSubscribed: () => void;
  onDismiss: () => void;
  dismissLabel: string;
}

const defaultFetch: FetchLike | undefined = typeof fetch === 'function' ? ((u, i) => fetch(u, i) as unknown as ReturnType<FetchLike>) : undefined;

export function EmailUpdatesForm(p: EmailFormProps) {
  const k = p.palette;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'error' } | null>(null);
  const [showPending, setShowPending] = useState(!!p.browserPending && p.placement === 'card');
  const locked = useRef(false);
  const done = p.subscribed;

  const submit = async () => {
    if (locked.current) return;
    if (!isValidEmail(email)) { setMsg({ text: EMAIL_COPY.invalid, tone: 'error' }); p.onOutcome({ kind: 'invalid' }); return; }
    locked.current = true;
    Keyboard.dismiss();
    setBusy(true); setMsg(null);
    try {
      const outcome = await subscribeByEmail(email, p.fetchFn ?? defaultFetch, p.openFallback);
      if (outcome.kind === 'subscribed') setMsg({ text: EMAIL_COPY.success, tone: 'good' });
      else if (outcome.kind === 'fallback') setShowPending(true);
      else if (outcome.kind === 'invalid') setMsg({ text: EMAIL_COPY.invalid, tone: 'error' });
      else setMsg({ text: EMAIL_COPY.error, tone: 'error' });
      p.onOutcome(outcome);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const reopen = async () => {
    Keyboard.dismiss();
    const url = isValidEmail(email) ? subscribeFallbackUrl(email) : SUBSTACK_BASE + '/subscribe';
    const ok = await p.openFallback(url).catch(() => false);
    if (!ok) setMsg({ text: EMAIL_COPY.error, tone: 'error' });
  };

  const button = (label: string, onPress: () => void, primary: boolean, id: string) => (
    <Pressable testID={id} accessibilityRole="button" onPress={onPress} disabled={busy} style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: primary ? k.accent : 'transparent', borderWidth: primary ? 0 : 1, borderColor: k.border, marginHorizontal: 4 }}>
      {busy && primary ? <ActivityIndicator color={k.accentText} /> : <Text maxFontSizeMultiplier={1.3} style={{ color: primary ? k.accentText : k.text, fontWeight: '700', fontSize: 15, textAlign: 'center' }}>{label}</Text>}
    </Pressable>
  );
  const link = (label: string, onPress: () => void, id: string) => (
    <Pressable testID={id} accessibilityRole="button" onPress={onPress} disabled={busy} style={{ minHeight: 40, justifyContent: 'center', marginRight: 16 }}>
      <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, fontSize: 14, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );

  const pending = !done && showPending;

  return (
    <View>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: k.text, fontWeight: '800', fontSize: 17 }}>{EMAIL_COPY.title}</Text>
      {done ? (
        <Text testID="email-updates-subscribed" maxFontSizeMultiplier={1.3} style={{ color: k.good, marginTop: 6, fontSize: 14 }}>{msg?.tone === 'good' ? msg.text : EMAIL_COPY.subscribed}</Text>
      ) : pending ? (
        <>
          <Text testID="email-updates-message" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 6, fontSize: 14 }}>{EMAIL_COPY.fallback}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {link(EMAIL_COPY.reopen, reopen, 'email-updates-reopen')}
            {link('Change email', () => { setShowPending(false); setMsg(null); }, 'email-updates-change')}
          </View>
        </>
      ) : (
        <>
          <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 4, fontSize: 14 }}>{EMAIL_COPY.body}</Text>
          <TextInput
            testID="email-updates-input"
            value={email}
            onChangeText={(v) => { setEmail(v); if (msg?.tone === 'error') setMsg(null); }}
            editable={!busy}
            maxLength={254}
            placeholder={EMAIL_COPY.placeholder}
            placeholderTextColor={k.sub}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submit}
            accessibilityLabel="Email address"
            style={{ marginTop: 10, minHeight: 44, borderWidth: 1, borderColor: k.border, borderRadius: 10, paddingHorizontal: 12, color: k.text, backgroundColor: k.field, fontSize: 16 }}
          />
          <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 6, fontSize: 12 }}>{EMAIL_COPY.consent}</Text>
          {p.browserPending ? link(EMAIL_COPY.confirmed, p.onConfirmSubscribed, 'email-updates-confirm-link') : null}
        </>
      )}
      {msg && msg.tone === 'error' && !done ? <Text testID="email-updates-error" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ color: k.error, marginTop: 6, fontSize: 13 }}>{msg.text}</Text> : null}
      <View style={{ flexDirection: 'row', marginTop: 12, marginHorizontal: -4 }}>
        {done ? null : pending
          ? button(EMAIL_COPY.confirmed, p.onConfirmSubscribed, true, 'email-updates-confirm')
          : button(EMAIL_COPY.subscribe, submit, true, 'email-updates-subscribe')}
        {button(done ? EMAIL_COPY.close : p.dismissLabel, p.onDismiss, false, 'email-updates-dismiss')}
      </View>
    </View>
  );
}

/** Bottom card shown from the 3rd session. */
export function EmailUpdatesCard(p: Omit<EmailFormProps, 'placement' | 'dismissLabel'> & { bottom?: number }) {
  const k = p.palette;
  return (
    <KeyboardAvoidingView pointerEvents="box-none" behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, justifyContent: 'flex-end' }}>
      <View pointerEvents="box-none" style={{ paddingHorizontal: 12, paddingBottom: p.bottom ?? 80 }}>
        <View testID="email-updates-card" style={{ backgroundColor: k.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: k.border, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <EmailUpdatesForm {...p} placement="card" dismissLabel={EMAIL_COPY.notNow} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Form expanded inside Settings by the permanent "Email updates" row. */
export function EmailUpdatesSettings(p: Omit<EmailFormProps, 'placement' | 'dismissLabel'>) {
  return (
    <View testID="email-updates-settings" style={{ paddingVertical: 8 }}>
      <EmailUpdatesForm {...p} placement="settings" dismissLabel={EMAIL_COPY.close} />
    </View>
  );
}
