import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import WelcomeScreen from './src/components/WelcomeScreen';
import WrappedStories from './src/components/WrappedStories';
import Dashboard from './src/components/Dashboard';

export default function App() {
  const [parsedData, setParsedData] = useState(null);
  const [viewState, setViewState] = useState('welcome'); // welcome | stories | dashboard

  const handleChatParsed = (data) => {
    setParsedData(data);
    setViewState('stories');
  };

  const handleStoriesFinished = () => {
    setViewState('dashboard');
  };

  const handleReset = () => {
    setParsedData(null);
    setViewState('welcome');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {viewState === 'welcome' && (
        <WelcomeScreen onDataLoaded={handleChatParsed} />
      )}
      {viewState === 'stories' && parsedData && (
        <WrappedStories
          chatData={parsedData}
          onFinish={handleStoriesFinished}
          onClose={handleReset}
        />
      )}
      {viewState === 'dashboard' && parsedData && (
        <Dashboard chatData={parsedData} onReset={handleReset} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4efe6',
  },
});
