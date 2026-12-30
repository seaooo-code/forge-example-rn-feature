import {AppRegistry} from 'react-native';
import FeatureApp from './src/FeatureApp';
import moduleConfig from './forge.module.json';

AppRegistry.registerComponent(moduleConfig.componentName, () => FeatureApp);
