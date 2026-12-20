import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/auth";
import { Loading } from "./src/components";
import { LanguageProvider, useLanguage } from "./src/i18n";
import AccountScreen from "./src/screens/AccountScreen";
import ListingsScreen from "./src/screens/ListingsScreen";
import PropertyScreen from "./src/screens/PropertyScreen";
import QueueScreen from "./src/screens/QueueScreen";
import RequestsScreen from "./src/screens/RequestsScreen";
import { colors } from "./src/theme";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const header = {
  headerStyle: { backgroundColor: colors.navy },
  headerTintColor: "#FFFFFF",
};

const ICONS = { Homes: "home", Queue: "hourglass", Requests: "document-text", Account: "person" };

function Homes() {
  const { t } = useLanguage();
  return (
    <Stack.Navigator screenOptions={header}>
      <Stack.Screen name="Listings" component={ListingsScreen} options={{ title: t("Verified Listings") }} />
      <Stack.Screen name="Property" component={PropertyScreen} options={{ title: t("Details") }} />
    </Stack.Navigator>
  );
}

function Main() {
  const { t } = useLanguage();
  const { ready } = useAuth();
  if (!ready) return <Loading />;

  return (
    <NavigationContainer>
      <Tabs.Navigator
        screenOptions={({ route }) => ({
          ...header,
          // The active tab is navy with an orange icon, so the label stays readable.
          tabBarActiveTintColor: colors.navy,
          tabBarInactiveTintColor: colors.muted,
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? ICONS[route.name] : `${ICONS[route.name]}-outline`}
              color={focused ? colors.orange : color}
              size={size}
            />
          ),
        })}
      >
        <Tabs.Screen name="Homes" component={Homes} options={{ title: t("Home"), headerShown: false }} />
        <Tabs.Screen name="Queue" component={QueueScreen} options={{ title: t("Queue") }} />
        <Tabs.Screen name="Requests" component={RequestsScreen} options={{ title: t("Rental Requests") }} />
        <Tabs.Screen name="Account" component={AccountScreen} options={{ title: t("Account") }} />
      </Tabs.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <Main />
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
