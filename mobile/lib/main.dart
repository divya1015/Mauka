import 'package:flutter/material.dart';
import 'screens/auth_screen.dart';
import 'screens/home_screen.dart';
import 'screens/onboarding_screen.dart';
import 'services/api_client.dart';

void main() {
  runApp(const MaukaApp());
}

class MaukaApp extends StatelessWidget {
  const MaukaApp({super.key});

  @override
  Widget build(BuildContext context) {
    const primaryColor = Color(0xFF3B4CCA);
    return MaterialApp(
      title: 'MAUKA',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: primaryColor,
          surface: const Color(0xFFF8FAFC),
        ),
        scaffoldBackgroundColor: const Color(0xFFF8FAFC),
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          centerTitle: false,
        ),
        cardTheme: CardThemeData(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFFCBD5E1)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
          ),
        ),
      ),
      home: const MaukaRoot(),
    );
  }
}

class MaukaRoot extends StatefulWidget {
  const MaukaRoot({super.key});

  @override
  State<MaukaRoot> createState() => _MaukaRootState();
}

class _MaukaRootState extends State<MaukaRoot> {
  final ApiClient _api = ApiClient();
  bool _checking = true;
  bool _authenticated = false;
  bool _onboardingDone = false;
  String? _connectionError;

  @override
  void initState() {
    super.initState();
    _checkSession();
  }

  Future<void> _checkSession() async {
    setState(() {
      _checking = true;
      _connectionError = null;
    });
    try {
      final token = await _api.getToken();
      if (token == null || token.isEmpty) {
        setState(() {
          _authenticated = false;
          _onboardingDone = false;
        });
        return;
      }
      final me = await _api.getMe();
      final user = me['user'] as Map<String, dynamic>?;
      setState(() {
        _authenticated = true;
        _onboardingDone = user?['onboardingCompleted'] == true;
      });
    } on ApiException catch (e) {
      if (e.statusCode == 401) {
        await _api.clearToken();
        if (mounted) {
          setState(() {
            _authenticated = false;
            _onboardingDone = false;
          });
        }
      } else if (mounted) {
        setState(() => _connectionError = e.toString());
      }
    } catch (e) {
      if (mounted) {
        setState(() => _connectionError = e.toString());
      }
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  Future<void> _logout() async {
    await _api.clearToken();
    setState(() {
      _authenticated = false;
      _onboardingDone = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_checking) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_connectionError != null) {
      return Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.wifi_off, size: 48),
                const SizedBox(height: 12),
                Text(_connectionError!, textAlign: TextAlign.center),
                const SizedBox(height: 16),
                FilledButton(onPressed: _checkSession, child: const Text('Retry')),
                TextButton(onPressed: _logout, child: const Text('Logout')),
              ],
            ),
          ),
        ),
      );
    }
    if (!_authenticated) {
      return AuthScreen(api: _api, onAuthenticated: _checkSession);
    }
    if (!_onboardingDone) {
      return OnboardingScreen(
        api: _api,
        onCompleted: () => setState(() => _onboardingDone = true),
      );
    }
    return HomeScreen(api: _api, onLogout: _logout);
  }
}
