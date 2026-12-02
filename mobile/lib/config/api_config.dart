class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:5001/api',
  );

  static const List<String> fallbackBaseUrls = [
    'http://192.168.1.14:5001/api',
    'http://10.0.2.2:5001/api',
  ];
}
