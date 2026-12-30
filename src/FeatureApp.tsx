import React, {useState} from 'react';
import {Pressable, StatusBar, StyleSheet, Text, View} from 'react-native';

export default function FeatureApp() {
  const [deployments, setDeployments] = useState(0);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>FEATURE</Text>
      </View>
      <Text style={styles.title}>Forge RN Feature</Text>
      <Text style={styles.description}>
        This bundle was built only after validating its injected Common artifact.
      </Text>
      <View style={styles.card}>
        <Text style={styles.count}>{deployments}</Text>
        <Text style={styles.counterLabel}>example deployments</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDeployments(value => value + 1)}
          style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}>
          <Text style={styles.buttonText}>Deploy again</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e6e8ff',
    borderRadius: 999,
    marginBottom: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: {color: '#3f46a5', fontSize: 12, fontWeight: '700'},
  button: {
    alignItems: 'center',
    backgroundColor: '#535bd6',
    borderRadius: 12,
    marginTop: 22,
    padding: 14,
  },
  buttonPressed: {opacity: 0.75},
  buttonText: {color: '#ffffff', fontSize: 16, fontWeight: '700'},
  card: {backgroundColor: '#ffffff', borderRadius: 20, marginTop: 28, padding: 22},
  count: {color: '#20234d', fontSize: 42, fontWeight: '700'},
  counterLabel: {color: '#6e7191', fontSize: 15},
  description: {color: '#646782', fontSize: 17, lineHeight: 26},
  screen: {backgroundColor: '#f3f2fb', flex: 1, justifyContent: 'center', padding: 28},
  title: {color: '#191b35', fontSize: 34, fontWeight: '700', marginBottom: 12},
});
