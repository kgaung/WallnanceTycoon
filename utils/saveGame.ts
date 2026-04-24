import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveGameData = async (gameData: any) => {
  try {
    await AsyncStorage.setItem('gameData', JSON.stringify(gameData));
  } catch (err) {
    console.error('❌ Failed to save game:', err);
  }
};