import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  FlatList,
  Text,
  View,
  Image,
  TouchableHighlight,
  ActivityIndicator,
} from "react-native";
import styles from "./styles";

const BASE = "https://www.themealdb.com/api/json/v1/1";

async function fetchRecipesByCategory(category) {
  const res = await fetch(`${BASE}/filter.php?c=${encodeURIComponent(category)}`);
  const json = await res.json();
  return json.meals ?? [];
}

async function fetchRecipesByArea(area) {
  const res = await fetch(`${BASE}/filter.php?a=${encodeURIComponent(area)}`);
  const json = await res.json();
  return json.meals ?? [];
}

async function fetchRecipesByIngredient(ingredient) {
  const ing = ingredient.toLowerCase().replace(/\s+/g, "_");
  const res = await fetch(`${BASE}/filter.php?i=${encodeURIComponent(ing)}`);
  const json = await res.json();
  return json.meals ?? [];
}

export default function RecipesListScreen(props) {
  const { navigation, route } = props;

  const { category, area, ingredient, title } = route.params || {};

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: title || category || area || ingredient || "Recipes",
    });
  }, [navigation, title, category, area, ingredient]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      try {
        let result = [];

        if (category) {
          result = await fetchRecipesByCategory(category);
        } else if (area) {
          result = await fetchRecipesByArea(area);
        } else if (ingredient) {
          result = await fetchRecipesByIngredient(ingredient);
        }

        if (mounted) {
          setRecipes(result);
        }
      } catch (e) {
        console.log("RecipesList error:", e);
        if (mounted) setRecipes([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [category, area, ingredient]);

  const onPressRecipe = (item) => {
    navigation.navigate("Recipe", { idMeal: item.idMeal });
  };

  const renderRecipes = ({ item }) => (
    <TouchableHighlight
      underlayColor="#E5E7EB"
      onPress={() => onPressRecipe(item)}
    >
      <View style={styles.container}>
        <Image style={styles.photo} source={{ uri: item.strMealThumb }} />
        <Text style={styles.title} numberOfLines={2}>
          {item.strMeal}
        </Text>
      </View>
    </TouchableHighlight>
  );

  if (loading) {
    return (
      <View style={{ marginTop: 40, alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!recipes.length) {
    return (
      <View style={{ marginTop: 40, alignItems: "center" }}>
        <Text>Aucune recette trouvée</Text>
      </View>
    );
  }

  return (
    <View>
      <FlatList
        data={recipes}
        renderItem={renderRecipes}
        keyExtractor={(item) => item.idMeal}
        numColumns={2}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
