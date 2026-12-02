import 'package:flutter/material.dart';
import '../services/api_client.dart';

class EditPreferencesScreen extends StatefulWidget {
  final ApiClient api;
  final Map<String, dynamic>? user;
  final Map<String, dynamic>? preferences;

  const EditPreferencesScreen({
    super.key,
    required this.api,
    required this.user,
    required this.preferences,
  });

  @override
  State<EditPreferencesScreen> createState() => _EditPreferencesScreenState();
}

class _EditPreferencesScreenState extends State<EditPreferencesScreen> {
  static const List<String> _suggestedSkills = [
    'Dance',
    'Singing',
    'Acting',
    'Photography',
    'Writing',
    'Debate',
    'Coding',
    'Hackathons',
    'Sports',
    'Internships',
    'Jobs',
    'Scholarships',
  ];

  late final TextEditingController _nameController;
  late final TextEditingController _cityController;
  late final TextEditingController _educationController;
  late final TextEditingController _customSkillsController;

  late String _goal;
  late String _gender;
  late Set<String> _selectedSkills;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final user = widget.user ?? {};
    final prefs = widget.preferences ?? {};

    _nameController = TextEditingController(text: user['name']?.toString() ?? '');
    _cityController = TextEditingController(text: user['city']?.toString() ?? 'Jaipur');
    _educationController = TextEditingController(text: user['educationLevel']?.toString() ?? '');

    _goal = prefs['primaryGoal']?.toString() ?? 'everything';
    _gender = user['gender']?.toString() ?? 'prefer_not_to_say';

    final existingInterests = (prefs['interests'] as List<dynamic>? ?? []).map((e) => e.toString());
    final existingSkills = (prefs['skills'] as List<dynamic>? ?? []).map((e) => e.toString());
    final combined = {...existingInterests, ...existingSkills};

    _selectedSkills = combined.where((s) => _suggestedSkills.contains(s)).toSet();
    final customOnly = combined.where((s) => !_suggestedSkills.contains(s)).toList();
    _customSkillsController = TextEditingController(text: customOnly.join(', '));
  }

  @override
  void dispose() {
    _nameController.dispose();
    _cityController.dispose();
    _educationController.dispose();
    _customSkillsController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });

    try {
      final customList = _customSkillsController.text
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty);
      final allSkills = {..._selectedSkills, ...customList}.toList();
      final city = _cityController.text.trim().isEmpty ? 'Jaipur' : _cityController.text.trim();
      final name = _nameController.text.trim();
      final education = _educationController.text.trim();

      if (name.length >= 2) {
        await widget.api.updateProfile({
          'name': name,
          'city': city,
          'gender': _gender,
          if (education.isNotEmpty) 'educationLevel': education,
        });
      }

      await widget.api.saveOnboarding({
        'primaryGoal': _goal,
        'city': city,
        'gender': _gender,
        if (education.isNotEmpty) 'educationLevel': education,
        'interests': allSkills,
        'skills': allSkills,
        'preferredCities': [city],
      });

      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Edit Profile & Preferences')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_error != null)
            Container(
              padding: const EdgeInsets.all(12),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(_error!, style: TextStyle(color: Colors.red.shade900)),
            ),
          TextField(
            controller: _nameController,
            decoration: const InputDecoration(labelText: 'Full Name', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            initialValue: _goal,
            decoration: const InputDecoration(labelText: 'Primary Goal', border: OutlineInputBorder()),
            items: const [
              DropdownMenuItem(value: 'everything', child: Text('Everything (Recommended)')),
              DropdownMenuItem(value: 'talent', child: Text('Talent & Hobbies')),
              DropdownMenuItem(value: 'jobs', child: Text('Jobs & Career')),
              DropdownMenuItem(value: 'student', child: Text('Student Opportunities')),
            ],
            onChanged: (v) => setState(() => _goal = v ?? 'everything'),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _cityController,
            decoration: const InputDecoration(labelText: 'Primary City', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _educationController,
            decoration: const InputDecoration(labelText: 'Education / Qualification (Optional)', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            initialValue: _gender,
            decoration: const InputDecoration(labelText: 'Gender (Optional)', border: OutlineInputBorder()),
            items: const [
              DropdownMenuItem(value: 'prefer_not_to_say', child: Text('Prefer not to say')),
              DropdownMenuItem(value: 'female', child: Text('Female')),
              DropdownMenuItem(value: 'male', child: Text('Male')),
              DropdownMenuItem(value: 'other', child: Text('Other')),
            ],
            onChanged: (v) => setState(() => _gender = v ?? 'prefer_not_to_say'),
          ),
          const SizedBox(height: 20),
          const Text('Skills & Interests (Tap to select/unselect)', style: TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _suggestedSkills.map((skill) {
              final selected = _selectedSkills.contains(skill);
              return FilterChip(
                label: Text(skill),
                selected: selected,
                onSelected: (checked) {
                  setState(() {
                    if (checked) {
                      _selectedSkills.add(skill);
                    } else {
                      _selectedSkills.remove(skill);
                    }
                  });
                },
              );
            }).toList(),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _customSkillsController,
            decoration: const InputDecoration(
              labelText: 'Other Skills / Interests (comma separated)',
              hintText: 'e.g. Poetry, Guitar, UI Design',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _saving ? null : _save,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Text(_saving ? 'Saving...' : 'Save Preferences'),
            ),
          ),
        ],
      ),
    );
  }
}
