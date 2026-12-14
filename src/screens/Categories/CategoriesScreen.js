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
import MenuImage from "../../components/MenuImage/MenuImage";

const BASE = "https://www.themealdb.com/api/json/v1/1";

// 🔹 fetch catégories
async function fetchCategories() {
  const res = await fetch(`${BASE}/categories.php`);
  const json = await res.json();
  return json.categories ?? [];
}

export default function CategoriesScreen(props) {
  const { navigation } = props;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: "Categories",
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
    fetchCategories()
      .then(setCategories)
      .finally(() => setLoading(false));
  }, []);

  const onPressCategory = (item) => {
    navigation.navigate("RecipesList", {
      category: item.strCategory,
      title: item.strCategory,
    });
  };

  const renderCategory = ({ item }) => (
    <TouchableHighlight
      underlayColor="#E5E7EB"
      onPress={() => onPressCategory(item)}
    >
      <View style={styles.categoriesItemContainer}>
        <Image
          style={styles.categoriesPhoto}
          source={{ uri: item.strCategoryThumb }}
        />
        <Text style={styles.categoriesName}>{item.strCategory}</Text>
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
        data={categories}
        renderItem={renderCategory}
        keyExtractor={(item) => item.idCategory}
      />
    </View>
  );
}
