import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  StatusBar,
  Dimensions,
  PanGestureHandler,
  State
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const { width, height } = Dimensions.get('window');
const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface BuildingComponent {
  id: string;
  type: string;
  name: string;
  description: string;
  category: string;
  color_variants: string[];
  image_base64: string;
}

interface PlacedComponent {
  id: string;
  componentId: string;
  x: number;
  y: number;
  color: string;
  rotation: number;
  scale: number;
}

export default function BuilderScreen() {
  const [user, setUser] = useState(null);
  const [components, setComponents] = useState<BuildingComponent[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('building');
  const [placedComponents, setPlacedComponents] = useState<PlacedComponent[]>([]);
  const [selectedComponent, setSelectedComponent] = useState<BuildingComponent | null>(null);
  const [buildName, setBuildName] = useState('');
  const [loading, setLoading] = useState(false);

  const categories = [
    { id: 'building', name: 'Building', emoji: '🏗️' },
    { id: 'vehicle', name: 'Vehicle', emoji: '🚗' },
    { id: 'character', name: 'Character', emoji: '👤' },
  ];

  useEffect(() => {
    loadUserData();
    loadComponents();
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

  const loadComponents = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/components`);
      if (response.ok) {
        const componentsData = await response.json();
        setComponents(componentsData);
      }
    } catch (error) {
      console.error('Error loading components:', error);
    }
  };

  const handleComponentSelect = (component: BuildingComponent) => {
    setSelectedComponent(component);
  };

  const handleCanvasPress = (event: any) => {
    if (!selectedComponent) return;

    const { locationX, locationY } = event.nativeEvent;
    
    const newComponent: PlacedComponent = {
      id: `placed_${Date.now()}`,
      componentId: selectedComponent.id,
      x: locationX,
      y: locationY,
      color: selectedComponent.color_variants[0] || '#FF6B6B',
      rotation: 0,
      scale: 1,
    };

    setPlacedComponents(prev => [...prev, newComponent]);
  };

  const handleComponentRemove = (componentId: string) => {
    setPlacedComponents(prev => prev.filter(comp => comp.id !== componentId));
  };

  const clearCanvas = () => {
    Alert.alert(
      'Clear Canvas',
      'Are you sure you want to remove all components?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: () => setPlacedComponents([]) }
      ]
    );
  };

  const saveBuild = async () => {
    if (!buildName.trim()) {
      Alert.alert('Error', 'Please enter a name for your build');
      return;
    }

    if (placedComponents.length === 0) {
      Alert.alert('Error', 'Please add some components to your build');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Please log in to save your build');
      return;
    }

    setLoading(true);

    try {
      // Generate a simple screenshot representation
      const screenshotBase64 = generateBuildScreenshot();
      
      const buildData = {
        user_id: user.id,
        name: buildName,
        game_mode: 'adventure', // Default mode
        components_data: {
          placed_components: placedComponents,
          canvas_size: { width, height: height * 0.6 }
        },
        image_base64: screenshotBase64,
        is_public: true
      };

      const response = await fetch(`${BACKEND_URL}/api/builds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildData),
      });

      if (response.ok) {
        Alert.alert('Success!', 'Your build has been saved!', [
          { text: 'OK', onPress: () => {
            setBuildName('');
            setPlacedComponents([]);
          }}
        ]);
      } else {
        throw new Error('Failed to save build');
      }
    } catch (error) {
      console.error('Save build error:', error);
      Alert.alert('Error', 'Failed to save your build');
    } finally {
      setLoading(false);
    }
  };

  const generateBuildScreenshot = () => {
    // Generate a simple SVG representation of the build
    const svgElements = placedComponents.map(comp => {
      const component = components.find(c => c.id === comp.componentId);
      if (!component) return '';
      
      return `<rect x="${comp.x}" y="${comp.y}" width="40" height="40" fill="${comp.color}" rx="4"/>`;
    }).join('');

    const svgData = `<svg width="${width}" height="${height * 0.6}" viewBox="0 0 ${width} ${height * 0.6}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#f0f0f0"/>
      ${svgElements}
    </svg>`;
    
    return `data:image/svg+xml;base64,${btoa(svgData)}`;
  };

  const filteredComponents = components.filter(comp => comp.category === selectedCategory);

  const renderComponent = (component: BuildingComponent) => (
    <TouchableOpacity
      key={component.id}
      style={[
        styles.componentCard,
        selectedComponent?.id === component.id && styles.selectedComponentCard
      ]}
      onPress={() => handleComponentSelect(component)}
    >
      <View style={[styles.componentIcon, { backgroundColor: component.color_variants[0] || '#FF6B6B' }]}>
        <Text style={styles.componentEmoji}>
          {component.type === 'block' ? '🧱' : 
           component.type === 'wheel' ? '⚪' : 
           component.type === 'weapon' ? '⚔️' : '🔧'}
        </Text>
      </View>
      <Text style={styles.componentName}>{component.name}</Text>
    </TouchableOpacity>
  );

  const renderPlacedComponent = (placedComp: PlacedComponent) => {
    const component = components.find(c => c.id === placedComp.componentId);
    if (!component) return null;

    return (
      <TouchableOpacity
        key={placedComp.id}
        style={[
          styles.placedComponent,
          {
            left: placedComp.x - 20,
            top: placedComp.y - 20,
            backgroundColor: placedComp.color,
            transform: [
              { rotate: `${placedComp.rotation}deg` },
              { scale: placedComp.scale }
            ]
          }
        ]}
        onPress={() => handleComponentRemove(placedComp.id)}
      >
        <Text style={styles.placedComponentText}>
          {component.type === 'block' ? '🧱' : 
           component.type === 'wheel' ? '⚪' : 
           component.type === 'weapon' ? '⚔️' : '🔧'}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Builder</Text>
          <TouchableOpacity style={styles.clearButton} onPress={clearCanvas}>
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        </View>

        {/* Canvas Area */}
        <View style={styles.canvasContainer}>
          <TouchableOpacity
            style={styles.canvas}
            onPress={handleCanvasPress}
            activeOpacity={1}
          >
            <Text style={styles.canvasHint}>
              {selectedComponent 
                ? `Tap to place ${selectedComponent.name}` 
                : 'Select a component to start building'}
            </Text>
            
            {/* Render placed components */}
            {placedComponents.map(renderPlacedComponent)}
          </TouchableOpacity>
        </View>

        {/* Build Actions */}
        <View style={styles.buildActions}>
          <View style={styles.buildNameContainer}>
            <Text
              style={styles.buildNameInput}
              onPress={() => {
                Alert.prompt(
                  'Build Name',
                  'Enter a name for your creation:',
                  (text) => setBuildName(text),
                  'plain-text',
                  buildName
                );
              }}
            >
              {buildName || 'Tap to name your build'}
            </Text>
          </View>
          
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.disabledButton]}
            onPress={saveBuild}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? 'Saving...' : '💾 Save Build'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Category Tabs */}
        <View style={styles.categoryContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map(category => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryTab,
                  selectedCategory === category.id && styles.selectedCategoryTab
                ]}
                onPress={() => setSelectedCategory(category.id)}
              >
                <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                <Text style={[
                  styles.categoryText,
                  selectedCategory === category.id && styles.selectedCategoryText
                ]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Components Palette */}
        <View style={styles.componentsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filteredComponents.map(renderComponent)}
          </ScrollView>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsText}>
            💡 Select a component, then tap on the canvas to place it. Tap placed components to remove them.
          </Text>
        </View>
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
    paddingVertical: 10,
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
  },
  clearButton: {
    padding: 8,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  canvasContainer: {
    flex: 1,
    margin: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  canvas: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  canvasHint: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    opacity: 0.7,
  },
  placedComponent: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  placedComponentText: {
    fontSize: 20,
  },
  buildActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  buildNameContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 12,
  },
  buildNameInput: {
    fontSize: 14,
    color: '#333',
  },
  saveButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  disabledButton: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  categoryContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 12,
  },
  selectedCategoryTab: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  categoryEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  categoryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  selectedCategoryText: {
    opacity: 1,
  },
  componentsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  componentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 12,
    minWidth: 80,
  },
  selectedComponentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 2,
    borderColor: '#fff',
  },
  componentIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  componentEmoji: {
    fontSize: 20,
  },
  componentName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  instructionsContainer: {
    backgroundColor: 'rgba(255, 230, 102, 0.9)',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
  },
  instructionsText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
    lineHeight: 16,
  },
});