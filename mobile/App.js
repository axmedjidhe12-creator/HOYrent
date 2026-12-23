import { useFonts } from "@expo-google-fonts/inter/useFonts";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import { useCallback, useEffect, useRef } from "react";
import { createNavigationContainerRef, DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/auth";
import { useNotificationAlerts } from "./src/device";
import { FeedbackProvider } from "./src/feedback";
import { LanguageProvider } from "./src/i18n";
import { TabBar } from "./src/layout";
import ManageScreen from "./src/manage/ManageScreen";
import AddHomeScreen from "./src/manage/AddHome";
import VerifyScreen from "./src/manage/Verify";
import SubscriptionScreen, { CheckoutScreen } from "./src/manage/Subscription";
import { RecordScreen, RecordsScreen } from "./src/manage/RecordScreens";
import { isStaff } from "./src/manage/sections";
import { ForgotPasswordScreen, LoginScreen, SignupScreen } from "./src/screens/AuthScreens";
import { AboutScreen, ContactScreen, PrivacyScreen, TermsScreen } from "./src/screens/ContentScreens";
import HomeScreen from "./src/screens/HomeScreen";
import ListingsScreen from "./src/screens/ListingsScreen";
import PropertyScreen from "./src/screens/PropertyScreen";
import {
  DashboardScreen,
  PasswordScreen,
  ProfileScreen,
  QueueScreen,
  RequestsScreen,
} from "./src/screens/TenantScreens";
import { ThemeProvider, useTheme } from "./src/theme";
import { Spinner } from "./src/ui";
import { UpdateWatcher } from "./src/updates";

const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef();
const SIGN_IN_PAGES = ["Login", "Signup", "ForgotPassword"];
const Tab = createBottomTabNavigator();

// Tenants keep their queue and requests in the bottom bar; everyone else has the dashboard there.
function Dashboard(props) {
  const { user } = useAuth();
  return isStaff(user) ? <ManageScreen {...props} back /> : <DashboardScreen {...props} />;
}

// The pages of the bar at the bottom. The bar shows each person the ones that are theirs.
const TABS = {
  Home: HomeScreen,
  Listings: ListingsScreen,
  Queue: QueueScreen,
  Requests: RequestsScreen,
  Manage: ManageScreen,
  Profile: ProfileScreen,
};

// The pages that open over them.
const SCREENS = {
  Property: PropertyScreen,
  Login: LoginScreen,
  Signup: SignupScreen,
  ForgotPassword: ForgotPasswordScreen,
  Dashboard,
  Records: RecordsScreen,
  AddHome: AddHomeScreen,
  Verify: VerifyScreen,
  Subscription: SubscriptionScreen,
  Checkout: CheckoutScreen,
  Record: RecordScreen,
  Password: PasswordScreen,
  About: AboutScreen,
  Contact: ContactScreen,
  Privacy: PrivacyScreen,
  Terms: TermsScreen,
};

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      {Object.entries(TABS).map(([name, component]) => (
        <Tab.Screen key={name} name={name} component={component} />
      ))}
    </Tab.Navigator>
  );
}

function Main() {
  const { ready, ended } = useAuth();
  const { c, dark } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  const waiting = useRef(false);

  // The server no longer accepts this person's session: ask for a login, right where they are.
  const askToLogIn = useCallback(() => {
    if (!navigationRef.isReady()) {
      waiting.current = true;
      return;
    }
    waiting.current = false;
    if (!SIGN_IN_PAGES.includes(navigationRef.getCurrentRoute()?.name)) {
      navigationRef.navigate("Login", { expired: true, back: true });
    }
  }, []);
  useEffect(() => {
    if (ended) askToLogIn();
  }, [ended, askToLogIn]);

  if (!ready) return <Spinner />;

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => waiting.current && askToLogIn()}
      theme={{
        ...base,
        colors: { ...base.colors, background: c.background, card: c.background, text: c.text, border: c.border },
      }}
    >
      {/* Every screen draws its own header. */}
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        {Object.entries(SCREENS).map(([name, component]) => (
          <Stack.Screen key={name} name={name} component={component} />
        ))}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function Shell() {
  const { dark } = useTheme();
  useNotificationAlerts();
  const [loaded, failed] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  if (!loaded && !failed) return <Spinner />;

  return (
    <FeedbackProvider>
      <StatusBar style={dark ? "light" : "dark"} />
      <Main />
      <UpdateWatcher />
    </FeedbackProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <Shell />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
