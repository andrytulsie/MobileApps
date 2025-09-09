import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const { width } = Dimensions.get('window');
const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function CharacterCreatorScreen() {
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  
  // Character customization state
  const [characterData, setCharacterData] = useState({
    name: '',
    skinColor: '#FFDBAC',
    hairColor: '#8B4513',
    clothingColor: '#4169E1',
    accessories: []
  });

  const skinColors = ['#FFDBAC', '#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#654321'];
  const hairColors = ['#8B4513', '#000000', '#FFD700', '#FF6347', '#32CD32', '#9370DB'];
  const clothingColors = ['#4169E1', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#F38BA8'];

  useEffect(() => {
    loadUserData();
    loadCharacters();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadCharacters = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (!userData) return;
      
      const userObj = JSON.parse(userData);
      const response = await fetch(`${BACKEND_URL}/api/characters/${userObj.id}`);
      
      if (response.ok) {
        const userCharacters = await response.json();
        setCharacters(userCharacters);
        if (userCharacters.length > 0) {
          setSelectedCharacter(userCharacters[0]);
        }
      }
    } catch (error) {
      console.error('Error loading characters:', error);
    }
  };

  const generateAvatarBase64 = () => {
    // Generate a simple SVG avatar based on character customization
    const svgData = `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <!-- Head -->
      <circle cx="50" cy="35" r="25" fill="${characterData.skinColor}" stroke="#000" stroke-width="2"/>
      <!-- Hair -->
      <ellipse cx="50" cy="20" rx="28" ry="15" fill="${characterData.hairColor}"/>
      <!-- Eyes -->
      <circle cx="42" cy="30" r="3" fill="#000"/>
      <circle cx="58" cy="30" r="3" fill="#000"/>
      <!-- Mouth -->
      <path d="M 45 42 Q 50 47 55 42" stroke="#000" stroke-width="2" fill="none"/>
      <!-- Body -->
      <rect x="35" y="55" width="30" height="35" fill="${characterData.clothingColor}" stroke="#000" stroke-width="2" rx="5"/>
      <!-- Arms -->
      <rect x="20" y="60" width="15" height="25" fill="${characterData.skinColor}" stroke="#000" stroke-width="2" rx="7"/>
      <rect x="65" y="60" width="15" height="25" fill="${characterData.skinColor}" stroke="#000" stroke-width="2" rx="7"/>
    </svg>`;
    
    return `data:image/svg+xml;base64,${btoa(svgData)}`;
  };

  const handleCreateCharacter = async () => {
    if (!characterData.name.trim()) {
      Alert.alert('Error', 'Please enter a character name');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Please log in to create a character');
      return;
    }

    setLoading(true);
    
    try {
      const avatarBase64 = generateAvatarBase64();
      
      const newCharacter = {
        user_id: user.id,
        name: characterData.name,
        avatar_base64: avatarBase64,
        skin_color: characterData.skinColor,
        hair_color: characterData.hairColor,
        clothing_color: characterData.clothingColor,
        accessories: characterData.accessories,
        is_active: true
      };

      const response = await fetch(`${BACKEND_URL}/api/characters`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCharacter),
      });

      const data = await response.json();
      
      if (response.ok) {
        Alert.alert('Success!', 'Character created successfully!', [
          { text: 'OK', onPress: () => {
            loadCharacters();
            setCharacterData({
              name: '',
              skinColor: '#FFDBAC',
              hairColor: '#8B4513',
              clothingColor: '#4169E1',
              accessories: []
            });
          }}
        ]);
      } else {
        throw new Error(data.detail || 'Failed to create character');
      }
    } catch (error) {
      console.error('Character creation error:', error);
      Alert.alert('Error', error.message || 'Failed to create character');
    } finally {
      setLoading(false);
    }
  };

  const renderCharacterPreview = () => {
    const avatarBase64 = generateAvatarBase64();
    
    return (
      <View style={styles.previewContainer}>
        <Text style={styles.previewTitle}>Character Preview</Text>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>👤</Text>
          <View style={[styles.avatarOverlay, { backgroundColor: characterData.skinColor }]}>
            <View style={[styles.hairOverlay, { backgroundColor: characterData.hairColor }]} />
          </View>
        </View>
        <Text style={styles.characterName}>{characterData.name || 'Unnamed Character'}</Text>
      </View>
    );
  };

  const renderColorPicker = (colors, selectedColor, onColorSelect, title) => (
    <View style={styles.colorSection}>
      <Text style={styles.colorTitle}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorScroll}>
        {colors.map((color, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.colorOption,
              { backgroundColor: color },
              selectedColor === color && styles.selectedColor
            ]}
            onPress={() => onColorSelect(color)}
          />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#FF6B6B', '#4ECDC4']} style={styles.gradient}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Character Creator</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          
          {/* Existing Characters */}
          {characters.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Characters</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {characters.map((character, index) => (
                  <TouchableOpacity
                    key={character.id}
                    style={[
                      styles.characterCard,
                      selectedCharacter?.id === character.id && styles.selectedCharacterCard
                    ]}
                    onPress={() => setSelectedCharacter(character)}
                  >
                    <Text style={styles.characterEmoji}>👤</Text>
                    <Text style={styles.characterCardName}>{character.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Character Creation */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Create New Character</Text>
            
            {/* Character Preview */}
            {renderCharacterPreview()}

            {/* Character Name Input */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Character Name</Text>
              <View style={styles.inputContainer}>
                <Text
                  style={styles.input}
                  onPress={() => {
                    Alert.prompt(
                      'Character Name',
                      'Enter your character\'s name:',
                      (text) => setCharacterData(prev => ({ ...prev, name: text })),
                      'plain-text',
                      characterData.name
                    );
                  }}
                >
                  {characterData.name || 'Tap to enter name'}
                </Text>
              </View>
            </View>

            {/* Skin Color */}
            {renderColorPicker(
              skinColors,
              characterData.skinColor,
              (color) => setCharacterData(prev => ({ ...prev, skinColor: color })),
              'Skin Color'
            )}

            {/* Hair Color */}
            {renderColorPicker(
              hairColors,
              characterData.hairColor,
              (color) => setCharacterData(prev => ({ ...prev, hairColor: color })),
              'Hair Color'
            )}

            {/* Clothing Color */}
            {renderColorPicker(
              clothingColors,
              characterData.clothingColor,
              (color) => setCharacterData(prev => ({ ...prev, clothingColor: color })),
              'Clothing Color'
            )}

            {/* Create Button */}
            <TouchableOpacity
              style={[styles.createButton, loading && styles.disabledButton]}
              onPress={handleCreateCharacter}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.createButtonText}>Create Character</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Actions for Selected Character */}
          {selectedCharacter && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Character Actions</Text>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => router.push('/builder')}
              >
                <Text style={styles.actionButtonText}>🏗️ Start Building</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => router.push('/game-setup')}
              >
                <Text style={styles.actionButtonText}>🎮 Play Games</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
  },
  placeholder: {
    width: 60,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  characterCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 12,
    minWidth: 80,
  },
  selectedCharacterCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderWidth: 2,
    borderColor: '#fff',
  },
  characterEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  characterCardName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  previewContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  avatarContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 40,
  },
  avatarOverlay: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    opacity: 0.3,
  },
  hairOverlay: {
    position: 'absolute',
    top: -10,
    width: 70,
    height: 30,
    borderRadius: 35,
    opacity: 0.5,
  },
  characterName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  input: {
    fontSize: 16,
    color: '#333',
  },
  colorSection: {
    marginBottom: 20,
  },
  colorTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  colorScroll: {
    paddingVertical: 4,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  selectedColor: {
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  createButton: {
    backgroundColor: '#45B7D1',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  disabledButton: {
    opacity: 0.7,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fff',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});