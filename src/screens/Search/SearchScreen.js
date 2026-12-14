import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  FlatList,
  Text,
  View,
  Image,
  TouchableHighlight,
  Pressable,
  ActivityIndicator,
} from "react-native";
import styles from "./styles";
import MenuImage from "../../components/MenuImage/MenuImage";
import { TextInput } from "react-native-gesture-handler";

const BASE = "https://www.themealdb.com/api/json/v1/1";

// 🔎 Recherche par nom de recette (gratuit)
async function searchMealsByName(query) {
  if (!query || !query.trim()) return [];
  const res = await fetch(`${BASE}/search.php?s=${encodeURIComponent(query)}`);
  const json = await res.json();
  return json.meals ?? [];
}

export default function SearchScreen(props) {
  const { navigation } = props;

  const [value, setValue] = useState("");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <MenuImage
          onPress={() => {
            navigation.openDrawer();
          }}
        />
      ),
      headerTitle: () => (
        <View style={styles.searchContainer}>
          <Image
            style={styles.searchIcon}
            source={require("../../../assets/icons/search.png")}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search recipes..."
            placeholderTextColor="#9CA3AF"
            onChangeText={handleSearch}
            value={value}
          />
          {value ? (
            <Pressable onPress={() => handleSearch("")}>
              <Image
                style={styles.searchIcon}
                source={require("../../../assets/icons/close.png")}
              />
            </Pressable>
          ) : null}
        </View>
      ),
      headerRight: () => <View />,
    });
  }, [navigation, value]);

  const handleSearch = async (text) => {
    setValue(text);

    if (!text) {
      setData([]);
      return;
    }

    setLoading(true);
    try {
      const results = await searchMealsByName(text);
      setData(results);
    } finally {
      setLoading(false);
    }
  };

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

  return (
    <View>
      {loading ? (
        <View style={{ marginTop: 30, alignItems: "center" }}>
          <ActivityIndicator size="large" />
        </View>
      ) : null}

      <FlatList
        vertical
        showsVerticalScrollIndicator={false}
        numColumns={2}
        data={data}
        renderItem={renderRecipes}
        keyExtractor={(item) => item.idMeal}
      />
    </View>
  );
}
