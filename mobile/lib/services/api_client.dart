import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/api_config.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;
  ApiException(this.message, {this.statusCode});
  @override
  String toString() => message;
}

class ApiClient {
  static const _tokenKey = 'mauka_user_token';

  Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  Future<void> saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
  }

  Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
  }

  String _activeBaseUrl = ApiConfig.baseUrl;

  Future<http.Response> _send(
    String baseUrl,
    String path, {
    required String method,
    required Map<String, String> headers,
    Map<String, dynamic>? body,
  }) {
    final uri = Uri.parse('$baseUrl$path');
    switch (method) {
      case 'POST':
        return http.post(uri, headers: headers, body: jsonEncode(body ?? {})).timeout(const Duration(seconds: 2));
      case 'PATCH':
        return http.patch(uri, headers: headers, body: jsonEncode(body ?? {})).timeout(const Duration(seconds: 2));
      case 'DELETE':
        return http.delete(uri, headers: headers).timeout(const Duration(seconds: 2));
      default:
        return http.get(uri, headers: headers).timeout(const Duration(seconds: 2));
    }
  }

  Future<Map<String, dynamic>> _request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
    bool auth = false,
  }) async {
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (auth) {
      final token = await getToken();
      if (token != null && token.isNotEmpty) {
        headers['Authorization'] = 'Bearer $token';
      }
    }

    final candidates = <String>{_activeBaseUrl, ApiConfig.baseUrl, ...ApiConfig.fallbackBaseUrls}.toList();
    late http.Response res;
    Object? lastError;

    for (final base in candidates) {
      try {
        res = await _send(base, path, method: method, headers: headers, body: body);
        _activeBaseUrl = base;
        lastError = null;
        break;
      } catch (e) {
        lastError = e;
      }
    }

    if (lastError != null) {
      throw ApiException('Cannot reach MAUKA server ($lastError)');
    }

    final decoded = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400 || decoded['success'] == false) {
      final err = decoded['error'] as Map<String, dynamic>?;
      throw ApiException(
        err?['message']?.toString() ?? 'Request failed (${res.statusCode})',
        statusCode: res.statusCode,
      );
    }
    return decoded;
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await _request('/auth/login', method: 'POST', body: {
      'email': email,
      'password': password,
    });
    final data = res['data'] as Map<String, dynamic>;
    await saveToken(data['token'] as String);
    return data;
  }

  Future<Map<String, dynamic>> register({
    required String name,
    required String email,
    required String password,
    String city = 'Jaipur',
  }) async {
    final res = await _request('/auth/register', method: 'POST', body: {
      'name': name,
      'email': email,
      'password': password,
      'city': city,
    });
    final data = res['data'] as Map<String, dynamic>;
    await saveToken(data['token'] as String);
    return data;
  }

  Future<Map<String, dynamic>> getMe() async {
    final res = await _request('/users/me', auth: true);
    return res['data'] as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> saveOnboarding(Map<String, dynamic> payload) async {
    final res = await _request('/users/onboarding', method: 'POST', body: payload, auth: true);
    return res['data'] as Map<String, dynamic>;
  }

  Future<List<dynamic>> getCategories() async {
    final res = await _request('/categories');
    return res['data'] as List<dynamic>;
  }

  Future<List<dynamic>> getLocations() async {
    final res = await _request('/locations');
    return res['data'] as List<dynamic>;
  }

  Future<List<dynamic>> getIndiaLocations() async {
    final res = await _request('/locations/india');
    return res['data'] as List<dynamic>;
  }

  Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> payload) async {
    final res = await _request('/users/me', method: 'PATCH', body: payload, auth: true);
    return res['data'] as Map<String, dynamic>;
  }

  Future<List<dynamic>> getOpportunities({
    String? q,
    String? category,
    String? state,
    String? city,
    String? mode,
    bool forMySkills = false,
    bool closingSoon = false,
  }) async {
    final params = <String, String>{};
    if (q != null && q.isNotEmpty) params['q'] = q;
    if (category != null && category.isNotEmpty) params['category'] = category;
    if (state != null && state.isNotEmpty) params['state'] = state;
    if (city != null && city.isNotEmpty) params['city'] = city;
    if (mode != null && mode.isNotEmpty) params['mode'] = mode;
    if (forMySkills) params['forMySkills'] = 'true';
    if (closingSoon) params['closingSoon'] = 'true';
    final query = Uri(queryParameters: params).query;
    final res = await _request('/opportunities${query.isNotEmpty ? '?$query' : ''}', auth: true);
    return res['data'] as List<dynamic>;
  }

  Future<List<dynamic>> getSavedOpportunities() async {
    final res = await _request('/users/saved', auth: true);
    return res['data'] as List<dynamic>;
  }

  Future<void> saveOpportunity(String id) async {
    await _request('/saved/$id', method: 'POST', body: {'status': 'saved'}, auth: true);
  }

  Future<void> markApplied(String id) async {
    await _request('/saved/$id', method: 'POST', body: {'status': 'applied'}, auth: true);
  }

  Future<void> removeSavedOpportunity(String id) async {
    await _request('/saved/$id', method: 'DELETE', auth: true);
  }

  Future<void> reportOpportunity({
    required String opportunityId,
    required String reason,
    String? notes,
  }) async {
    await _request('/reports', method: 'POST', auth: true, body: {
      'opportunityId': opportunityId,
      'reason': reason,
      if (notes != null && notes.isNotEmpty) 'notes': notes,
    });
  }

  Future<Map<String, dynamic>> getOpportunityById(String id) async {
    final res = await _request('/opportunities/$id');
    return res['data'] as Map<String, dynamic>;
  }

  Future<List<dynamic>> getNotifications() async {
    final res = await _request('/notifications', auth: true);
    return res['data'] as List<dynamic>;
  }

  Future<void> markNotificationRead(String id) async {
    await _request('/notifications/$id/read', method: 'PATCH', auth: true);
  }

  Future<void> markAllNotificationsRead() async {
    await _request('/notifications/read-all', method: 'PATCH', auth: true);
  }

  Future<void> deleteAccount() async {
    await _request('/users/me', method: 'DELETE', auth: true);
    await clearToken();
  }

  Future<Map<String, dynamic>> submitOpportunity(Map<String, dynamic> payload) async {
    final res = await _request('/opportunities/submit', method: 'POST', body: payload);
    return res['data'] as Map<String, dynamic>;
  }
}
