import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  function handleLogin() {
    if (username === 'admin' && password === '1234') {
      router.push('/(tabs)/Profiling');
    } else {
      setError('Invalid username or password.');
    }
  }

  return (
    <View style={styles.container}>

      <Image
        source={require('../../assets/images/BarangayLogo.jpg')}
        style={styles.logo}
      />
      <Text style={styles.appTitle}>Barangay Tampadong</Text>
      <Text style={styles.appSubtitle}>Data Profiling System</Text>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Welcome Back!</Text>
        <Text style={styles.panelSub}>Login admin to access your account</Text>

        <TextInput
          placeholder="Username"
          placeholderTextColor="#aaa"
          style={styles.input}
          value={username}
          onChangeText={setUsername}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#aaa"
          secureTextEntry
          style={styles.input}
          value={password}
          onChangeText={setPassword}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Login</Text>
        </TouchableOpacity>
      </View>

      

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#56668b',
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 12,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#f8fafc',
    marginBottom: 4,
  },
  appSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 30,
  },
  panel: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  panelTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f8fafc',
    marginBottom: 4,
  },
  panelSub: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    color: '#f8fafc',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#3b82f6',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  error: {
    color: '#f87171',
    marginBottom: 10,
    fontSize: 13,
  },
});