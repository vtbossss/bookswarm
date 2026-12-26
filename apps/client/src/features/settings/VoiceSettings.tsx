import { Notice } from '@/components/Notice';
import { Option, OptionGroup } from '@/components/Option';
import { Text } from '@/components/Text';
import type { Language, Script, Settings } from '@/lib/api/settings';
import { useChangeSettings, useSettings } from '@/lib/queries';
import { useTheme } from '@/lib/theme';

import { Setting } from './Setting';

/** The 10 languages that Blurt can speak, plus English, each in its own letters */
const languages: Record<Language, [own: string, english: string]> = {
  'hi-IN': ['हिन्दी', 'Hindi'],
  'bn-IN': ['বাংলা', 'Bengali'],
  'mr-IN': ['मराठी', 'Marathi'],
  'te-IN': ['తెలుగు', 'Telugu'],
  'ta-IN': ['தமிழ்', 'Tamil'],
  'gu-IN': ['ગુજરાતી', 'Gujarati'],
  'kn-IN': ['ಕನ್ನಡ', 'Kannada'],
  'od-IN': ['ଓଡ଼ିଆ', 'Odia'],
  'ml-IN': ['മലയാളം', 'Malayalam'],
  'pa-IN': ['ਪੰਜਾਬੀ', 'Punjabi'],
  'en-IN': ['English', 'English'],
};
const languageIds = Object.keys(languages) as Language[];

const scripts: Record<Script, [label: string, example: string]> = {
  native: ['Its own letters', 'मुझे उस पर भरोसा नहीं'],
  latin: ['English letters', 'Mujhe us par bharosa nahi'],
};
const scriptIds = Object.keys(scripts) as Script[];

const AUTOMATIC = 'Automatic';
// The backend saves both today, and starts to use them in its phases 2 and 3
const LATER = 'Blurt saves your choice now, and will start to use it soon.';

export function VoiceSettings() {
  const { theme } = useTheme();
  const { data, isPending, isError, refetch } = useSettings();
  const change = useChangeSettings();

  if (isError) {
    return (
      <Notice action={{ label: 'Try again', onPress: () => void refetch() }}>
        Your language settings did not load.
      </Notice>
    );
  }
  const { language, script }: Settings = data ?? { language: null, script: null };
  const waiting = isPending ? 'One moment' : null;
  const later = (
    <Text size="small" color={theme.muted}>
      {LATER}
    </Text>
  );

  return (
    <>
      <Setting
        title="Recap language"
        value={waiting ?? (language ? languages[language][0] : AUTOMATIC)}
      >
        {later}
        <OptionGroup label="Recap language">
          <Option
            label={AUTOMATIC}
            detail="The language you speak"
            chosen={language === null}
            onChoose={() => change.mutate({ language: null })}
          />
          {languageIds.map((id) => (
            <Option
              key={id}
              label={languages[id][0]}
              detail={id === 'en-IN' ? undefined : languages[id][1]}
              chosen={language === id}
              onChoose={() => change.mutate({ language: id })}
            />
          ))}
        </OptionGroup>
      </Setting>
      <Setting
        title="Show my words in"
        value={waiting ?? (script ? scripts[script][0] : AUTOMATIC)}
      >
        {later}
        <OptionGroup label="Show my words in">
          <Option
            label={AUTOMATIC}
            detail="As Blurt hears them"
            chosen={script === null}
            onChoose={() => change.mutate({ script: null })}
          />
          {scriptIds.map((id) => (
            <Option
              key={id}
              label={scripts[id][0]}
              detail={scripts[id][1]}
              chosen={script === id}
              onChoose={() => change.mutate({ script: id })}
            />
          ))}
        </OptionGroup>
      </Setting>
      {change.isError && (
        <Notice>That choice was not saved. Check your connection, then try again.</Notice>
      )}
    </>
  );
}
