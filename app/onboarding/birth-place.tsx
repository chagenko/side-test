import {
  View, Text, Pressable, TextInput,
  ActivityIndicator, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { useUserStore } from '../../lib/store/user-store';
import { colors } from '../../constants/colors';
import { OnboardingProgress } from '../../components/OnboardingProgress';
import { BackButton } from '../../components/BackButton';
import { BirthPlaceMap } from '../../components/BirthPlaceMap';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase/config';

interface PlaceResult {
  id: string | number;
  displayName: string;    // Short: "Cologne, Germany"
  city: string;
  country: string;
  lat: number;
  lon: number;
}

interface SelectedPlace extends PlaceResult {
  timezone: string;
}

/**
 * Search runs through our Cloud Function (cache + limits + provider choice). The public
 * Nominatim server must never be called from the app: max 1 request/s for the whole app
 * and no client-side autocomplete (OSMF usage policy).
 */
const searchPlacesFn = httpsCallable<{ q: string }, { places: (PlaceResult & { timezone: string | null })[] }>(functions, 'searchPlaces');

async function searchPlaces(query: string): Promise<(PlaceResult & { timezone?: string | null })[]> {
  if (query.trim().length < 3) return [];
  const { data } = await searchPlacesFn({ q: query.trim() });
  return data.places;
}

async function resolveTimezone(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
    );
    const data = await res.json() as { timezone?: { name?: string } };
    return data.timezone?.name ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
}

export default function BirthPlaceScreen() {
  const router = useRouter();
  const { updateUser } = useUserStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<(PlaceResult & { timezone?: string | null })[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedPlace | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced Nominatim search
  useEffect(() => {
    if (selected) return; // Don't search after selection
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim().length < 3) {
      setResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const places = await searchPlaces(query);
        setResults(places);
        setSearchError(places.length === 0 ? 'No places found. Try the city name in English or add the country.' : null);
      } catch (e: unknown) {
        setResults([]);
        const code = (e as { code?: string }).code;
        setSearchError(code === 'functions/resource-exhausted' ? 'Search is busy. Please try again in a moment.' : 'Search is not available right now. Check your connection.');
      } finally {
        setIsSearching(false);
      }
    }, 600);
  }, [query, selected]);

  async function handleSelect(place: PlaceResult & { timezone?: string | null }) {
    setResults([]);
    setQuery(place.displayName);
    const timezone = place.timezone ?? await resolveTimezone(place.lat, place.lon);
    setSelected({ ...place, timezone });
  }

  function handleQueryChange(text: string) {
    setQuery(text);
    if (selected) setSelected(null); // Reset selection when user types again
  }

  async function useCurrentLocation() {
    setIsLocating(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission denied. Please search manually.');
        return;
      }

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const geoResults = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (geoResults.length === 0) {
        setLocationError('Could not find this location. Please search manually.');
        return;
      }

      const geo = geoResults[0];
      const city = geo.city ?? geo.subregion ?? geo.region ?? 'Unknown';
      const country = geo.country ?? '';
      const timezone = await resolveTimezone(loc.coords.latitude, loc.coords.longitude);

      const place: SelectedPlace = {
        id: 0,
        displayName: `${city}${country ? `, ${country}` : ''}`,
        city,
        country,
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        timezone,
      };

      setSelected(place);
      setQuery(place.displayName);
      setResults([]);
    } catch (err) {
      setLocationError('Could not get location. Please search manually.');
    } finally {
      setIsLocating(false);
    }
  }

  function handleContinue() {
    if (!selected) return;
    updateUser({
      birthCity:     selected.city,
      birthCountry:  selected.country,
      birthLat:      selected.lat,
      birthLon:      selected.lon,
      birthTimezone: selected.timezone,
    });
    router.push('/onboarding/intent');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <View style={{ flex: 1, paddingHorizontal: 32, gap: 14 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 16, marginBottom: 24 }}>
          <BackButton />
          <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
            <OnboardingProgress current={5} total={6} />
          </View>
        </View>

        <View style={{ gap: 8, marginBottom: 24 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            Birth Place
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>
            Where were{'\n'}you born?
          </Text>
        </View>

        {/* Search input */}
        <View style={{
          backgroundColor: colors.cloud,
          borderRadius: 12,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          borderWidth: selected ? 1.5 : 1,
          borderColor: selected ? colors.sage : colors.mist,
        }}>
          <TextInput
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Search city…"
            placeholderTextColor={colors.fog}
            autoCorrect={false}
            autoCapitalize="words"
            style={{
              flex: 1,
              fontFamily: 'Inter-Regular',
              fontSize: 16,
              color: colors.night,
              paddingVertical: 14,
              ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
            }}
          />
          {isSearching && <ActivityIndicator color={colors.fog} size="small" />}
          {selected && (
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.sage }} />
          )}
        </View>

        {/* Search results dropdown */}
        {results.length > 0 && !selected && (
          <View style={{
            backgroundColor: colors.cloud,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.mist,
            overflow: 'hidden',
            maxHeight: 240,
          }}>
            {results.map((place, index) => (
              <Pressable
                key={place.id}
                onPress={() => handleSelect(place)}
                style={({ pressed }) => ({
                  padding: 14,
                  paddingHorizontal: 16,
                  backgroundColor: pressed ? colors.linen : colors.cloud,
                  borderTopWidth: index > 0 ? 1 : 0,
                  borderTopColor: colors.mist,
                })}
              >
                <Text style={{ fontSize: 15, color: colors.night }}>{place.city}</Text>
                <Text style={{ fontSize: 12, color: colors.fog, marginTop: 2 }}>{place.country}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Current location */}
        {!selected && (
          <Pressable
            onPress={useCurrentLocation}
            disabled={isLocating}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            {isLocating ? (
              <ActivityIndicator color={colors.twilight} size="small" />
            ) : (
              <>
                <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: colors.twilight, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.twilight }} />
                </View>
                <Text style={{ fontSize: 15, color: colors.twilight, fontWeight: '500' }}>
                  Use my current location
                </Text>
              </>
            )}
          </Pressable>
        )}

        {/* Location error */}
        {locationError && (
          <Text style={{ fontSize: 13, color: colors.mars }}>{locationError}</Text>
        )}

        {searchError && !selected && (
          <Text style={{ fontSize: 13, color: colors.fog }}>{searchError}</Text>
        )}

        {/* Map in the Siderea palette — own vector data, no map API */}
        <View style={{ marginTop: 8 }}>
          <BirthPlaceMap lat={selected?.lat ?? null} lon={selected?.lon ?? null} label={selected ? selected.displayName : undefined} />
          <Text style={{ fontSize: 11, color: colors.fog, marginTop: 6 }}>Place search © OpenStreetMap contributors</Text>
        </View>

        {/* Confirmed selection */}
        {selected && (
          <View style={{
            backgroundColor: colors.sage + '15',
            borderRadius: 12,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.sage + '60',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <View>
              <Text style={{ fontSize: 15, color: colors.night, fontWeight: '500' }}>
                {selected.city}, {selected.country}
              </Text>
              <Text style={{ fontSize: 12, color: colors.fog, marginTop: 3 }}>
                {selected.lat.toFixed(4)}°, {selected.lon.toFixed(4)}° · {selected.timezone}
              </Text>
            </View>
            <Pressable onPress={() => { setSelected(null); setQuery(''); }}>
              <Text style={{ fontSize: 13, color: colors.fog }}>Change</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: 32, paddingBottom: 32 }}>
        <Pressable
          onPress={handleContinue}
          disabled={!selected}
          style={({ pressed }) => ({
            backgroundColor: selected ? colors.night : colors.mist,
            borderRadius: 100,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ fontSize: 16, color: selected ? colors.linen : colors.fog, fontWeight: '600' }}>
            Continue
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
