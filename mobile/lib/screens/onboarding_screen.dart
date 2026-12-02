import 'package:flutter/material.dart';
import '../services/api_client.dart';

class OnboardingScreen extends StatefulWidget {
  final ApiClient api;
  final VoidCallback onCompleted;

  const OnboardingScreen({super.key, required this.api, required this.onCompleted});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  String _goal = 'everything';
  String _gender = 'prefer_not_to_say';
  final _cityController = TextEditingController(text: 'Jaipur');
  final _interestsController = TextEditingController();
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _cityController.dispose();
    _interestsController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final interests = _interestsController.text
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toList();
      final city = _cityController.text.trim().isEmpty ? 'Jaipur' : _cityController.text.trim();

      await widget.api.saveOnboarding({
        'primaryGoal': _goal,
        'city': city,
        'gender': _gender,
        'interests': interests,
        'preferredCities': [city],
      });
      if (mounted) widget.onCompleted();
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Personalize MAUKA')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('What brings you to MAUKA?', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              initialValue: _goal,
              decoration: const InputDecoration(border: OutlineInputBorder()),
              items: const [
                DropdownMenuItem(value: 'everything', child: Text('Everything (Recommended)')),
                DropdownMenuItem(value: 'talent', child: Text('Talent & Hobbies')),
                DropdownMenuItem(value: 'jobs', child: Text('Jobs & Career')),
                DropdownMenuItem(value: 'student', child: Text('Student Opportunities')),
              ],
              onChanged: (v) => setState(() => _goal = v ?? 'everything'),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _cityController,
              decoration: const InputDecoration(
                labelText: 'Current City',
                helperText: 'Launch focus: Jaipur (you can change anytime)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _interestsController,
              decoration: const InputDecoration(
                labelText: 'Interests / Skills (comma separated, optional)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: _gender,
              decoration: const InputDecoration(
                labelText: 'Gender (Optional)',
                helperText: 'Only used if an opportunity specifies eligibility',
                border: OutlineInputBorder(),
              ),
              items: const [
                DropdownMenuItem(value: 'prefer_not_to_say', child: Text('Prefer not to say')),
                DropdownMenuItem(value: 'female', child: Text('Female')),
                DropdownMenuItem(value: 'male', child: Text('Male')),
                DropdownMenuItem(value: 'other', child: Text('Other')),
              ],
              onChanged: (v) => setState(() => _gender = v ?? 'prefer_not_to_say'),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!, style: TextStyle(color: Colors.red.shade700)),
            ],
            const SizedBox(height: 24),
            FilledButton(
              onPressed: _saving ? null : _save,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 14),
                child: Text(_saving ? 'Saving...' : 'Continue to Feed'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
