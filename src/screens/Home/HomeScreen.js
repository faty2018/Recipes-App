import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  FlatList,
  Text,
  View,
  TouchableHighlight,
  Image,
  ActivityIndicator,
} from "react-native";
import styles from "./styles";
import MenuImage from "../../components/MenuImage/MenuImage";

const BASE = "https://www.themealdb.com/api/json/v1/1";


async function fetchRandomMeal() {
  const res = await fetch(`${BASE}/random.php`);
  const json = await res.json();
  return json.meals?.[0] ?? null;
}

export default function HomeScreen(props) {
  const { navigation } = props;

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <MenuImage
          onPress={() => {
            navigation.openDrawer();
          }}
        />
      ),
      headerRight: () => <View />,
      title: "Discover",
    });
  }, [navigation]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      try {
        // 👉 on charge 10 recettes random
        const requests = Array.from({ length: 10 }).map(fetchRandomMeal);
        const results = await Promise.all(requests);
        const unique = results.filter(Boolean);
        if (mounted) setRecipes(unique);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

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
        <Text style={styles.category}>{item.strCategory}</Text>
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

  return (
    <View>
      <FlatList
        vertical
        showsVerticalScrollIndicator={false}
        numColumns={2}
        data={recipes}
        renderItem={renderRecipes}
        keyExtractor={(item) => item.idMeal}
      />
    </View>
  );
}
