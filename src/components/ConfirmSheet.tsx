// "Are you sure?" as a sheet (Reddit / Atoms on Mobbin): an icon, the question, one line on what happens, a red
// action and a grey way back. Used by Labs → Confirm before deleting, in place of the two-tap "Tap again".
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Sheet } from './Sheet';
import { Txt } from './ui';
import { R, S, tint, usePalette } from '../theme';

export function ConfirmSheet({ open, title, message, action, onConfirm, onClose, icon, back = 'Go back', danger = true }: {
  open: boolean; title: string; message: string; action: string; onConfirm: () => void; onClose: () => void;
  icon?: (color: string) => ReactNode; back?: string | null; danger?: boolean;
}) {
  const p = usePalette();
  return (
    <Sheet open={open} title={title} action={action} danger={danger} onClose={onClose}
      onAction={() => { onClose(); onConfirm(); }} secondary={back ? { label: back, onPress: onClose } : undefined}>
      <View style={{ alignItems: 'center', gap: S.s3 }}>
        {icon ? (
          <View style={{ width: 56, height: 56, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? tint(p.redInk, 0.14) : p.raise2 }}>
            {icon(danger ? p.redInk : p.ink)}
          </View>
        ) : null}
        <Txt dim style={{ textAlign: 'center' }}>{message}</Txt>
      </View>
    </Sheet>
  );
}
