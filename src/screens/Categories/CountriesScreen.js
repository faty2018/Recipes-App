import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  FlatList,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  TextInput,
} from "react-native";
import MenuImage from "../../components/MenuImage/MenuImage";

const BASE = "https://www.themealdb.com/api/json/v1/1";

// ✅ Mapping Area -> ISO country code (flagcdn)
const AREA_FLAGS = {
  American: "us",
  British: "gb",
  Canadian: "ca",
  Chinese: "cn",
  Dutch: "nl",
  Egyptian: "eg",
  French: "fr",
  Greek: "gr",
  Indian: "in",
  Italian: "it",
  Japanese: "jp",
  Mexican: "mx",
  Moroccan: "ma",
  Spanish: "es",
  Thai: "th",
  Tunisian: "tn",
  Turkish: "tr",
  Vietnamese: "vn",
  Portuguese: "pt",
  Russian: "ru",
  Croatian: "hr",
  Polish: "pl",
  Irish: "ie",
  Jamaican: "jm",
  Ukrainian: "ua",
  Uruguayan: "uy",
  Australian: "au",
  Malaysian: "my",
  Norwegian: "no",
  Algerian: "dz",
  Lebanese: "lb",
  Syrian: "sy",
  Argentinian: "ar",
  Colombian: "co",
  Cuban: "cu",
  "Saudi Arabian": "sa",
};


const AREA_EMOJI = {
  American: "🇺🇸",
  British: "🇬🇧",
  Canadian: "🇨🇦",
  Chinese: "🇨🇳",
  Dutch: "🇳🇱",
  Egyptian: "🇪🇬",
  French: "🇫🇷",
  Greek: "🇬🇷",
  Indian: "🇮🇳",
  Italian: "🇮🇹",
  Japanese: "🇯🇵",
  Mexican: "🇲🇽",
  Moroccan: "🇲🇦",
  Spanish: "🇪🇸",
  Thai: "🇹🇭",
  Tunisian: "🇹🇳",
  Turkish: "🇹🇷",
  Vietnamese: "🇻🇳",
  Portuguese: "🇵🇹",
  Russian: "🇷🇺",
  Croatian: "🇭🇷",
  Polish: "🇵🇱",
  Irish: "🇮🇪",
  Jamaican: "🇯🇲",
  Ukrainian: "🇺🇦",
  Uruguayan: "🇺🇾",
  Australian: "🇦🇺",
  Malaysian: "🇲🇾",
  Norwegian: "🇳🇴",
  Algerian: "🇩🇿",
  Lebanese: "🇱🇧",
  Syrian: "🇸🇾",
  Argentinian: "🇦🇷",
  Colombian: "🇨🇴",
  Cuban: "🇨🇺",
  "Saudi Arabian": "🇸🇦",
};

function normalizeArea(s) {
  return (s || "").trim();
}

function getFlagUrl(area) {
  const code = AREA_FLAGS[area];
  if (!code) return null;
  return `https://flagcdn.com/w80/${code}.png`;
}

// 🔹 fetch list of areas
async function fetchAreas() {
  const res = await fetch(`${BASE}/list.php?a=list`);
  const json = await res.json();
  return json.meals ?? []; 
}

export default function CountriesScreen(props) {
  const { navigation } = props;

  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useLayoutEffect(() => {
    navigation.setOptions({
      title: "countries",
      headerTitleStyle: {
        fontWeight: "bold",
        textAlign: "center",
        alignSelf: "center",
        flex: 1,
      },
      headerLeft: () => (
        <MenuImage
          onPress={() => {
            navigation.openDrawer();
          }}
        />
      ),
      headerRight: () => <View />,
    });
  }, [navigation]);

  useEffect(() => {
    fetchAreas()
      .then((data) => {
        const cleaned = (data || [])
          .map((x) => ({ strArea: normalizeArea(x.strArea) }))
          .filter((x) => x.strArea);

        // tri A->Z mais met "Unknown" à la fin
        cleaned.sort((a, b) => {
          if (a.strArea === "Unknown") return 1;
          if (b.strArea === "Unknown") return -1;
          return a.strArea.localeCompare(b.strArea);
        });

        setAreas(cleaned);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter((x) => x.strArea.toLowerCase().includes(q));
  }, [areas, query]);

  const onPressArea = (item) => {
    navigation.navigate("RecipesList", {
      area: item.strArea,
      title: item.strArea,
    });
  };

  const renderArea = ({ item }) => {
    const flagUrl = getFlagUrl(item.strArea);
    const emoji = AREA_EMOJI[item.strArea] || "🌍";

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onPressArea(item)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
          backgroundColor: "#FFFFFF",
        }}
      >

        {flagUrl ? (
          <Image
            source={{ uri: flagUrl }}
            style={{
              width: 36,
              height: 26,
              borderRadius: 6,
              backgroundColor: "#E5E7EB",
            }}
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: 36,
              height: 26,
              borderRadius: 6,
              backgroundColor: "#F3F4F6",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 18 }}>{emoji}</Text>
          </View>
        )}

        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: "#111111" }}>
            {item.strArea}
          </Text>
          <Text style={{ marginTop: 2, color: "#6B7280", fontSize: 12 }}>
            Tap to explore meals
          </Text>
        </View>

        <Text style={{ color: "#9CA3AF", fontSize: 18 }}>›</Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={{ marginTop: 40, alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* Search bar */}
      <View
        style={{
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
          backgroundColor: "#FFFFFF", 
        }}
      >
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search cuisine (e.g. Moroccan, Italian...)"
          placeholderTextColor="#9CA3AF"
          style={{
            height: 44,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#E5E7EB",
            paddingHorizontal: 12,
            color: "#111111",
            backgroundColor: "#F9FAFB",
          }}
        />
      </View>

      <FlatList
        data={filteredAreas}
        renderItem={renderArea}
        keyExtractor={(item, index) => `${item.strArea}_${index}`}
        ListEmptyComponent={
          <View style={{ padding: 16 }}>
            <Text style={{ color: "#6B7280" }}>
              No cuisines found for “{query}”.
            </Text>
          </View>
        }
      />
    </View>
  );
}
