import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  Text,
  View,
  Image,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
  FlatList,
  Platform,
} from "react-native";
import BackButton from "../../components/BackButton/BackButton";
import Carousel, { Pagination } from "react-native-reanimated-carousel";
import { useSharedValue } from "react-native-reanimated";

const { width: viewportWidth } = Dimensions.get("window");
const BASE = "https://www.themealdb.com/api/json/v1/1";

// 🔹 fetch recette par idMeal
async function fetchMealById(idMeal) {
  const res = await fetch(`${BASE}/lookup.php?i=${idMeal}`);
  const json = await res.json();
  return json.meals?.[0] ?? null;
}
function toIngredientUrlName(name) {
  return encodeURIComponent((name || "").trim());
}

function ingredientThumb(name) {
  return `https://www.themealdb.com/images/ingredients/${toIngredientUrlName(name)}.png`;
}


function extractIngredients(meal) {
  const list = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (ing && ing.trim()) {
      list.push({
        name: ing.trim(),
        measure: (measure || "").trim(),
      });
    }
  }
  return list;
}

function Chip({ label }) {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "rgba(255,255,255,0.86)",
        borderWidth: 1,
        borderColor: "rgba(0,0,0,0.06)",
      }}
    >
      <Text style={{ fontWeight: "800", color: "#111827", fontSize: 12 }}>
        {label}
      </Text>
    </View>
  );
}


function IngredientCard({ item }) {
  const url = ingredientThumb(item.name);

  return (
    <View
      style={{
        width: (Dimensions.get("window").width - 32 - 12) / 2,
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 12,
      }}
    >
      <View
        style={{
          height: 92,
          borderRadius: 14,
          backgroundColor: "#F3F4F6",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <Image
          source={{ uri: url }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="contain"
        />
      </View>

      <Text
        numberOfLines={1}
        style={{ marginTop: 10, fontWeight: "900", color: "#111827" }}
      >
        {item.name}
      </Text>

      {!!item.measure && (
        <Text numberOfLines={1} style={{ marginTop: 4, color: "#6B7280" }}>
          {item.measure}
        </Text>
      )}
    </View>
  );
}

export default function RecipeScreen({ navigation, route }) {
  const idMeal = route.params?.idMeal;

  const [meal, setMeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showIngredients, setShowIngredients] = useState(false);

  const sliderRef = useRef(null);
  const progress = useSharedValue(0);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTransparent: true,
      headerLeft: () => <BackButton onPress={() => navigation.goBack()} />,
      headerRight: () => <View />,
    });
  }, [navigation]);

  useEffect(() => {
    if (!idMeal) return;

    setLoading(true);
    fetchMealById(idMeal)
      .then(setMeal)
      .finally(() => setLoading(false));
  }, [idMeal]);

  const ingredients = useMemo(() => (meal ? extractIngredients(meal) : []), [meal]);

  const images = useMemo(() => {
    if (!meal?.strMealThumb) return [];
    return [meal.strMealThumb, meal.strMealThumb, meal.strMealThumb];
  }, [meal]);

  if (loading || !meal) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const renderImage = ({ item }) => (
    <View style={{ width: viewportWidth, height: viewportWidth }}>
      <Image source={{ uri: item }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 140,
          backgroundColor: "rgba(0,0,0,0.35)",
        }}
      />
    </View>
  );

  const onPressPagination = (index) => {
    sliderRef.current?.scrollTo({
      count: index - progress.value,
      animated: true,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* HERO */}
      <View style={{ height: viewportWidth }}>
        <Carousel
          ref={(c) => (sliderRef.current = c)}
          loop={false}
          width={viewportWidth}
          height={viewportWidth}
          autoPlay={false}
          data={images}
          renderItem={renderImage}
          onProgressChange={progress}
        />

        <Pagination.Basic
          progress={progress}
          data={images}
          dotStyle={{
            width: 7,
            height: 7,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.65)",
          }}
          containerStyle={{
            position: "absolute",
            bottom: 10,
            width: "100%",
            justifyContent: "center",
          }}
          onPress={onPressPagination}
        />

        {/* Title overlay */}
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 18 }}>
          <Text
            numberOfLines={2}
            style={{
              color: "white",
              fontSize: 26,
              fontWeight: "900",
              textShadowColor: "rgba(0,0,0,0.45)",
              textShadowOffset: { width: 0, height: 2 },
              textShadowRadius: 6,
            }}
          >
            {meal.strMeal}
          </Text>

          <View style={{ flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            {meal.strCategory ? <Chip label={meal.strCategory} /> : null}
            {meal.strArea ? <Chip label={meal.strArea} /> : null}
            {ingredients.length ? <Chip label={`${ingredients.length} ingredients`} /> : null}
          </View>
        </View>
      </View>

      {/* CONTENT */}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 34 }} showsVerticalScrollIndicator={false}>
        {/* Action buttons */}
        <View style={{ flexDirection: "row", gap: 12, marginTop: 4 }}>
          <TouchableOpacity
            onPress={() => setShowIngredients(true)}
            activeOpacity={0.85}
            style={{
              flex: 1,
              backgroundColor: "#111827",
              borderRadius: 14,
              paddingVertical: 12,
              alignItems: "center",
            }}
          >
            <Text style={{ color: "white", fontWeight: "900" }}>View ingredients</Text>
          </TouchableOpacity>

          
        </View>

        {/* Instructions */}
        <View style={{ marginTop: 18 }}>
          <Text style={{ fontSize: 18, fontWeight: "900", color: "#111827" }}>Instructions</Text>
          <Text style={{ marginTop: 10, color: "#374151", lineHeight: 22 }}>
            {meal.strInstructions}
          </Text>
        </View>

        {/* Ingredients preview */}
        <View style={{ marginTop: 18 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: "#111827" }}>Ingredients</Text>
            <Pressable onPress={() => setShowIngredients(true)}>
              <Text style={{ color: "#6D28D9", fontWeight: "900" }}>See all</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
            {ingredients.slice(0, 6).map((x, idx) => (
              <View
                key={`${x.name}_${idx}`}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: "#F3F4F6",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                }}
              >
                <Text style={{ color: "#111827", fontWeight: "800" }}>{x.name}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* INGREDIENTS MODAL (bottom sheet) */}
      <Modal
        visible={showIngredients}
        transparent
        animationType="slide"
        onRequestClose={() => setShowIngredients(false)}
      >
        {/* backdrop */}
        <Pressable onPress={() => setShowIngredients(false)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)" }} />

        {/* sheet */}
        <View
          style={{
            backgroundColor: "#FFFFFF",
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingHorizontal: 16,
            paddingBottom: Platform.OS === "ios" ? 26 : 18,
            maxHeight: "75%",
          }}
        >
          <View
            style={{
              alignSelf: "center",
              width: 52,
              height: 5,
              borderRadius: 999,
              backgroundColor: "#E5E7EB",
              marginBottom: 10,
            }}
          />

          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: "#111827" }}>Ingredients</Text>
            <Pressable onPress={() => setShowIngredients(false)}>
              <Text style={{ fontWeight: "900", color: "#6B7280" }}>Close</Text>
            </Pressable>
          </View>

          <Text style={{ marginTop: 6, color: "#6B7280" }}>{ingredients.length} items</Text>

          <FlatList
            style={{ marginTop: 14 }}
            data={ingredients}
            keyExtractor={(item, idx) => `${item.name}_${idx}`}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: "space-between", marginBottom: 12 }}
            renderItem={({ item }) => <IngredientCard item={item} />}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </Modal>
    </View>
  );
}
