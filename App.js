import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppProvider } from './src/utils/AppContext';
import { initAdminIfNeeded } from './src/utils/initAdmin';

import LoginUsernameScreen from './src/screens/LoginUsernameScreen';
import LoginPinScreen from './src/screens/LoginPinScreen';
import HomeScreen from './src/screens/HomeScreen';
import AdminScreen from './src/screens/AdminScreen';
import BauCuaMenuScreen from './src/screens/BauCuaMenuScreen';
import BauCuaLobbyScreen from './src/screens/BauCuaLobbyScreen';
import BauCuaGameScreen from './src/screens/BauCuaGameScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  useEffect(() => {
    initAdminIfNeeded();
  }, []);

  return (
    <AppProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="LoginUsername" component={LoginUsernameScreen} />
          <Stack.Screen name="LoginPin" component={LoginPinScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Admin" component={AdminScreen} />
          <Stack.Screen name="BauCuaMenu" component={BauCuaMenuScreen} />
          <Stack.Screen name="BauCuaLobby" component={BauCuaLobbyScreen} />
          <Stack.Screen name="BauCuaGame" component={BauCuaGameScreen} options={{ orientation: 'landscape' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </AppProvider>
  );
}
