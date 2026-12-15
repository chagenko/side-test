import { View, Text, Pressable } from 'react-native';
import { colors } from '../constants/colors';
import { LockIcon } from './icons/LockIcon';
import type { ReadingContent } from '../types';

interface Props {
  reading: ReadingContent;
  isPremium: boolean;
  onUnlockPremium?: () => void;
}

const SECTION_HEADER_STYLE_FREE = {
  fontFamily: 'Inter-SemiBold' as const,
  fontSize: 11,
  color: colors.fog,
  letterSpacing: 2,
  textTransform: 'uppercase' as const,
  marginBottom: 6,
};

const SECTION_HEADER_STYLE_PREMIUM = {
  ...SECTION_HEADER_STYLE_FREE,
  color: colors.twilight,
};

// Astrological context caption — fog, Inter 11px, shown below section text
function AstroContext({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <Text style={{
      fontFamily: 'Inter-Medium',
      fontSize: 11,
      color: colors.fog,
      letterSpacing: 0.3,
      marginTop: 6,
    }}>
      Based on: {text}
    </Text>
  );
}

// Placeholder text used for blurred locked cards
const LOCKED_PLACEHOLDERS: { label: string; teaser: string; blurText: string }[] = [
  {
    label: 'Relationships',
    teaser: 'How Venus and the 7th house are shaping your connections today.',
    blurText: 'Venus moves through your chart today activating the area of partnerships and deep connection. There is an invitation to be more vulnerable than usual, to let someone see the parts of you that usually stay hidden. A conversation you have been avoiding may carry unexpected warmth.',
  },
  {
    label: 'Career & Purpose',
    teaser: 'What Saturn and the 10th house are asking of you right now.',
    blurText: 'Saturn casts a steady eye on your ambitions today, asking you to build something that lasts rather than something that impresses. The pressure you feel is not punishment — it is your future self asking you to take one deliberate step forward. Choose depth over speed.',
  },
  {
    label: 'Your Inner World',
    teaser: 'The emotional undercurrent your Moon sign is running today.',
    blurText: 'Your Moon sign colours everything today with a particular emotional texture. Neptune softens the edges of reality and invites you inward. What you call confusion may actually be intuition gathering itself. Trust the images and feelings arriving in quiet moments.',
  },
];

function LockedSectionCard({
  label,
  teaser,
  blurText,
  onUnlock,
}: {
  label: string;
  teaser: string;
  blurText: string;
  onUnlock?: () => void;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.cloud,
        borderRadius: 16,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.mist,
        padding: 24,
        gap: 8,
        overflow: 'hidden',
      }}
    >
      <Text style={SECTION_HEADER_STYLE_FREE}>{label}</Text>

      {/* Blurred placeholder text — very low opacity, takes real space */}
      <Text
        style={{
          fontFamily: 'Inter-Regular',
          fontSize: 15,
          color: colors.night,
          lineHeight: 25,
          opacity: 0.12,
        }}
        numberOfLines={4}
      >
        {blurText}
      </Text>

      {/* Overlay centered over the blurred text */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingHorizontal: 20,
          paddingTop: 32,
        }}
      >
        <LockIcon size={16} color={colors.fog} />
        <Text
          style={{
            fontFamily: 'Inter-Regular',
            fontSize: 14,
            color: colors.dusk,
            textAlign: 'center',
            lineHeight: 20,
          }}
        >
          {teaser}
        </Text>
        <Pressable
          onPress={onUnlock}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1, marginTop: 4 })}
        >
          <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24 }}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>
              Unlock Premium →
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

export function ReadingCard({ reading, isPremium, onUnlockPremium }: Props) {
  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 16 }}>
      {/* Premium badge */}
      {isPremium && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.twilight }} />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
            Personal Reading
          </Text>
        </View>
      )}

      {/* Headline */}
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 26, color: colors.night, lineHeight: 34 }}>
        {reading.headline}
      </Text>

      {/* Energy */}
      <View>
        <Text style={isPremium ? SECTION_HEADER_STYLE_PREMIUM : SECTION_HEADER_STYLE_FREE}>
          Energy
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          {reading.energy}
        </Text>
        <AstroContext text={reading.energyContext} />
      </View>

      {/* Focus */}
      <View>
        <Text style={isPremium ? SECTION_HEADER_STYLE_PREMIUM : SECTION_HEADER_STYLE_FREE}>
          Focus
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          {reading.focus}
        </Text>
      </View>

      {/* Life-area sections: premium shows real content, free shows locked cards */}
      {isPremium ? (
        <>
          {reading.relationships && (
            <View>
              <Text style={SECTION_HEADER_STYLE_PREMIUM}>Relationships</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
                {reading.relationships}
              </Text>
              <AstroContext text={reading.relationshipsContext} />
            </View>
          )}

          {reading.career && (
            <View>
              <Text style={SECTION_HEADER_STYLE_PREMIUM}>Career & Purpose</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
                {reading.career}
              </Text>
              <AstroContext text={reading.careerContext} />
            </View>
          )}

          {reading.innerWorld && (
            <View>
              <Text style={SECTION_HEADER_STYLE_PREMIUM}>Your Inner World</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
                {reading.innerWorld}
              </Text>
              <AstroContext text={reading.innerWorldContext} />
            </View>
          )}
        </>
      ) : (
        <>
          {LOCKED_PLACEHOLDERS.map((p) => (
            <LockedSectionCard
              key={p.label}
              label={p.label}
              teaser={p.teaser}
              blurText={p.blurText}
              onUnlock={onUnlockPremium}
            />
          ))}
        </>
      )}

      {/* Do This / Avoid This */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, backgroundColor: colors.sage + '18', borderRadius: 8, padding: 12, gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: colors.sage, letterSpacing: 2, textTransform: 'uppercase' }}>
            Embrace
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.night, lineHeight: 20 }}>
            {reading.doThis.replace(/^Embrace\s*/i, '')}
          </Text>
        </View>
        <View style={{ flex: 1, backgroundColor: colors.amber + '18', borderRadius: 8, padding: 12, gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: colors.amber, letterSpacing: 2, textTransform: 'uppercase' }}>
            Release
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.night, lineHeight: 20 }}>
            {reading.avoidThis.replace(/^Release\s*/i, '')}
          </Text>
        </View>
      </View>

      {/* Intention */}
      <View style={{ borderTopWidth: 1, borderTopColor: colors.mist, paddingTop: 14 }}>
        <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 18, color: colors.night, lineHeight: 26, textAlign: 'center' }}>
          "{reading.intention}"
        </Text>
      </View>
    </View>
  );
}
