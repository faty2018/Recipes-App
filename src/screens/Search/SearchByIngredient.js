import React, { useEffect, useMemo, useState, useCallback, useLayoutEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Image,
  StyleSheet,
  SafeAreaView,
  Platform,
  ActivityIndicator,
} from "react-native";
import MenuImage from "../../components/MenuImage/MenuImage";

const BASE = "https://www.themealdb.com/api/json/v1/1";

// 1) Full ingredient list (for suggestions/autocomplete)
async function fetchAllIngredients() {
  const res = await fetch(`${BASE}/list.php?i=list`);
  const json = await res.json();
  return (json.meals ?? []).map((x) => x.strIngredient).filter(Boolean);
}

// 2) Meals for 1 ingredient (returns idMeal, strMeal, strMealThumb)
async function fetchMealsByIngredient(ingredient) {
  // NOTE: TheMealDB accepts "chicken breast" as-is; underscores can sometimes reduce matches.
  const ing = ingredient.trim().toLowerCase();
  const res = await fetch(`${BASE}/filter.php?i=${encodeURIComponent(ing)}`);
  const json = await res.json();
  return json.meals ?? []; // null if no matches
}

// 3) Multi-ingredient search (free): merge + score + ANY/ALL mode
async function findMealsByIngredients(selectedIngredients, mode = "ANY") {
  const selected = selectedIngredients
    .map((s) => (s || "").trim().toLowerCase())
    .filter(Boolean);

  if (selected.length === 0) return [];

  const lists = await Promise.all(selected.map(fetchMealsByIngredient));

  // map: idMeal -> {idMeal,strMeal,strMealThumb, matched:Set, score}
  const map = new Map();

  selected.forEach((ing, idx) => {
    for (const meal of lists[idx]) {
      const id = meal.idMeal;
      if (!map.has(id)) {
        map.set(id, {
          idMeal: meal.idMeal,
          strMeal: meal.strMeal,
          strMealThumb: meal.strMealThumb,
          matched: new Set([ing]),
        });
      } else {
        map.get(id).matched.add(ing);
      }
    }
  });

  let merged = Array.from(map.values()).map((m) => ({
    ...m,
    score: m.matched.size,
    totalSelected: selected.length,
    missingCount: selected.length - m.matched.size,
  }));

  if (mode === "ALL") {
    merged = merged.filter((m) => m.score === selected.length);
  } else {
    merged = merged.filter((m) => m.score > 0);
  }

  merged.sort((a, b) => b.score - a.score || a.strMeal.localeCompare(b.strMeal));
  return merged;
}

function normalize(s) {
  return (s || "").trim().toLowerCase();
}

function Chip({ label, onRemove }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{label}</Text>
      <Pressable onPress={onRemove} hitSlop={10} style={styles.chipCloseBtn}>
        <Text style={styles.chipCloseText}>✕</Text>
      </Pressable>
    </View>
  );
}

function Segmented({ value, onChange }) {
  return (
    <View style={styles.segmentWrap}>
      <Pressable
        onPress={() => onChange("ANY")}
        style={[styles.segmentBtn, value === "ANY" && styles.segmentBtnActive]}
      >
        <Text style={[styles.segmentText, value === "ANY" && styles.segmentTextActive]}>
          At least 1
        </Text>
      </Pressable>

      <Pressable
        onPress={() => onChange("ALL")}
        style={[styles.segmentBtn, value === "ALL" && styles.segmentBtnActive]}
      >
        <Text style={[styles.segmentText, value === "ALL" && styles.segmentTextActive]}>
          All
        </Text>
      </Pressable>
    </View>
  );
}

export default function SearchByIngredient({ navigation }) {
  const [allIngredients, setAllIngredients] = useState([]);
  const [ingredientsLoading, setIngredientsLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]); // ["onion", "garlic", ...]
  const [mode, setMode] = useState("ANY"); // "ANY" | "ALL"

  const [results, setResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  useLayoutEffect(() => {
      navigation.setOptions({
        title: "My Fridge",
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



  // Load ingredients once
  useEffect(() => {
    let mounted = true;
    setIngredientsLoading(true);

    fetchAllIngredients()
      .then((list) => {
        if (!mounted) return;
        // Normalize + sort for nicer suggestions
        const cleaned = (list || [])
          .map((x) => x.trim())
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b));
        setAllIngredients(cleaned);
      })
      .catch(console.log)
      .finally(() => mounted && setIngredientsLoading(false));

    return () => {
      mounted = false;
    };
  }, []);

  const suggestions = useMemo(() => {
    const q = normalize(query);
    if (!q) return allIngredients.slice(0, 12);
    return allIngredients
      .filter((i) => i.toLowerCase().includes(q))
      .slice(0, 12);
  }, [query, allIngredients]);

  const addIngredient = useCallback(
    (name) => {
      const ing = normalize(name);
      if (!ing) return;
      if (selected.includes(ing)) return;
      setSelected((prev) => [ing, ...prev]);
      setQuery("");
    },
    [selected]
  );

  const removeIngredient = useCallback((name) => {
    setSelected((prev) => prev.filter((x) => x !== name));
  }, []);

  const clearAll = useCallback(() => {
    setSelected([]);
    setResults([]);
    setQuery("");
  }, []);

  const search = useCallback(async () => {
    if (selected.length === 0) {
      setResults([]);
      return;
    }
    try {
      setSearchLoading(true);
      const found = await findMealsByIngredients(selected, mode);
      setResults(found);
    } finally {
      setSearchLoading(false);
    }
  }, [selected, mode]);

  const onPressRecipe = useCallback(
    (item) => {
      if (item?.idMeal) {
        navigation.navigate("Recipe", { idMeal: item.idMeal });
      }
    },
    [navigation]
  );

  const headerRightInfo = useMemo(() => {
    if (selected.length === 0) return "0 ingredients";
    if (selected.length === 1) return "1 ingredient";
    return `${selected.length} ingredients`;
  }, [selected.length]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My fridge</Text>
            <Text style={styles.subtitle}>Pick ingredients → find meals</Text>
          </View>

          <View style={styles.headerPill}>
            <Text style={styles.headerPillText}>{headerRightInfo}</Text>
          </View>
        </View>

        {/* Input + add */}
        <View style={styles.inputRow}>
          <View style={styles.inputWrap}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Add an ingredient (e.g. onion)"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
              returnKeyType="search"
              onSubmitEditing={() => {
                const q = normalize(query);
                if (!q) return;

                // If it exists in the list, add it; otherwise still allow adding typed value.
                // (TheMealDB can still return results for ingredients not in list)
                addIngredient(q);
              }}
            />
          </View>

          <Pressable
            onPress={() => {
              if (suggestions.length > 0) addIngredient(suggestions[0]);
              else if (query.trim()) addIngredient(query);
            }}
            style={styles.addBtn}
          >
            <Text style={styles.addBtnText}>＋</Text>
          </Pressable>
        </View>

        {/* Suggestions */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Suggestions</Text>
          <Text style={styles.sectionHint}>
            {ingredientsLoading ? "Loading..." : "Type to filter"}
          </Text>
        </View>

        <View style={styles.suggestionsWrap}>
          {ingredientsLoading ? (
            <View style={{ paddingVertical: 6 }}>
              <ActivityIndicator />
            </View>
          ) : (
            suggestions.map((ing) => {
              const already = selected.includes(normalize(ing));
              return (
                <Pressable
                  key={ing}
                  onPress={() => addIngredient(ing)}
                  disabled={already}
                  style={[styles.suggestionChip, already && styles.suggestionChipDisabled]}
                >
                  <Text style={[styles.suggestionText, already && styles.suggestionTextDisabled]}>
                    {ing}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Selected chips */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Selected</Text>
          <Pressable onPress={clearAll} style={styles.clearBtn}>
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        </View>

        <View style={styles.selectedWrap}>
          {selected.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No ingredients yet</Text>
              <Text style={styles.emptyText}>
                Add ingredients using the input or tap suggestions.
              </Text>
            </View>
          ) : (
            selected.map((name) => (
              <Chip key={name} label={name} onRemove={() => removeIngredient(name)} />
            ))
          )}
        </View>

        {/* Mode + Search */}
        <View style={styles.controlsRow}>
          <Segmented value={mode} onChange={setMode} />
          <Pressable
            onPress={search}
            disabled={selected.length === 0 || searchLoading}
            style={[
              styles.searchBtn,
              (selected.length === 0 || searchLoading) && styles.searchBtnDisabled,
            ]}
          >
            <Text style={styles.searchBtnText}>
              {searchLoading ? "Searching..." : "Search"}
            </Text>
          </Pressable>
        </View>

        {/* Results */}
        <View style={[styles.sectionRow, { marginTop: 14 }]}>
          <Text style={styles.sectionTitle}>
            Results {results.length ? `(${results.length})` : ""}
          </Text>
          <Text style={styles.sectionHint}>
            {mode === "ALL" ? "Must contain all" : "Contains at least one"}
          </Text>
        </View>

        <FlatList
          data={results}
          keyExtractor={(item) => item.idMeal}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => onPressRecipe(item)} style={styles.card}>
              <Image source={{ uri: item.strMealThumb }} style={styles.cardImage} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={styles.cardTitle}>
                  {item.strMeal}
                </Text>

                <View style={styles.badgeRow}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      ✅ {item.score}/{item.totalSelected}
                    </Text>
                  </View>

                  <View style={[styles.badge, styles.badgeMuted]}>
                    <Text style={[styles.badgeText, styles.badgeMutedText]}>
                      Missing: {item.missingCount}
                    </Text>
                  </View>
                </View>

                <Text numberOfLines={1} style={styles.cardMeta}>
                  Tap to view recipe
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.emptyResults}>
              <Text style={styles.emptyTitle}>No results yet</Text>
              <Text style={styles.emptyText}>
                Select ingredients, then tap “Search”.
              </Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 10 },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { fontSize: 28, fontWeight: "800", color: "#111111" },
  subtitle: { marginTop: 4, color: "#6B7280" },

  headerPill: {
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  headerPillText: { color: "#111111", fontWeight: "700" },

  inputRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  inputWrap: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  input: {
    color: "#111111",
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 14 : 12,
    fontSize: 16,
  },
  addBtn: {
    width: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111827",
  },
  addBtnText: { fontSize: 22, fontWeight: "900", color: "#FFFFFF" },

  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 8,
  },
  sectionTitle: { color: "#111111", fontWeight: "800" },
  sectionHint: { color: "#6B7280" },

  clearBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  clearText: { color: "#EF4444", fontWeight: "800" },

  suggestionsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 6,
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  suggestionChipDisabled: { opacity: 0.6 },
  suggestionText: { color: "#111111", fontWeight: "700" },
  suggestionTextDisabled: { color: "#9CA3AF" },

  selectedWrap: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "#EDE9FE",
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },
  chipText: { color: "#4C1D95", fontWeight: "900" },
  chipCloseBtn: { marginLeft: 10 },
  chipCloseText: { color: "#4C1D95", fontWeight: "900" },

  emptyBox: {
    width: "100%",
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  emptyTitle: { color: "#111111", fontWeight: "900", marginBottom: 4 },
  emptyText: { color: "#6B7280" },

  controlsRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10 },
  segmentWrap: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    padding: 4,
    flex: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  segmentBtnActive: { backgroundColor: "#FFFFFF" },
  segmentText: { color: "#111111", fontWeight: "800" },
  segmentTextActive: { color: "#111111" },

  searchBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#7C5CFF",
  },
  searchBtnDisabled: { opacity: 0.5 },
  searchBtnText: { color: "#FFFFFF", fontWeight: "900" },

  card: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 10,
    alignItems: "center",
  },
  cardImage: { width: 72, height: 72, borderRadius: 16, backgroundColor: "#E5E7EB" },
  cardTitle: { color: "#111111", fontWeight: "900", fontSize: 15 },
  cardMeta: { marginTop: 6, color: "#6B7280" },

  badgeRow: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#DCFCE7",
  },
  badgeMuted: { backgroundColor: "#FEF3C7" },
  badgeText: { color: "#065F46", fontWeight: "900" },
  badgeMutedText: { color: "#92400E", fontWeight: "900" },

  emptyResults: {
    marginTop: 8,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
});
