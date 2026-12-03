import 'package:flutter/material.dart';
import '../services/api_client.dart';

class SubmitOpportunityScreen extends StatefulWidget {
  final ApiClient api;

  const SubmitOpportunityScreen({super.key, required this.api});

  @override
  State<SubmitOpportunityScreen> createState() => _SubmitOpportunityScreenState();
}

class _SubmitOpportunityScreenState extends State<SubmitOpportunityScreen> {
  String _category = 'talent_creative';
  String _mode = 'offline';
  bool _submitting = false;
  String? _error;

  final _titleController = TextEditingController();
  final _orgController = TextEditingController();
  final _cityController = TextEditingController(text: 'Jaipur');
  final _stateController = TextEditingController(text: 'Rajasthan');
  final _sourceUrlController = TextEditingController();
  final _applyUrlController = TextEditingController();
  final _offlineContactController = TextEditingController();
  final _descController = TextEditingController();

  @override
  void dispose() {
    _titleController.dispose();
    _orgController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _sourceUrlController.dispose();
    _applyUrlController.dispose();
    _offlineContactController.dispose();
    _descController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      await widget.api.submitOpportunity({
        'title': _titleController.text.trim(),
        'category': _category,
        'mode': _mode,
        'organizationName': _orgController.text.trim(),
        'city': _cityController.text.trim().isEmpty ? 'Not specified' : _cityController.text.trim(),
        if (_stateController.text.trim().isNotEmpty) 'state': _stateController.text.trim(),
        'sourceUrl': _sourceUrlController.text.trim(),
        if (_applyUrlController.text.trim().isNotEmpty) 'officialApplyUrl': _applyUrlController.text.trim(),
        if (_offlineContactController.text.trim().isNotEmpty)
          'offlineContactRoute': _offlineContactController.text.trim(),
        'description': _descController.text.trim(),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Submitted for verification! Thank you.')),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Submit an Opportunity')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const Text(
            'Share a genuine job, audition, fest, workshop, or competition with youth.',
            style: TextStyle(color: Color(0xFF64748B)),
          ),
          const SizedBox(height: 16),
          if (_error != null)
            Container(
              padding: const EdgeInsets.all(12),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(_error!, style: TextStyle(color: Colors.red.shade900)),
            ),
          TextField(
            controller: _titleController,
            decoration: const InputDecoration(labelText: 'Opportunity Title *'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _category,
            decoration: const InputDecoration(labelText: 'Category *'),
            items: const [
              DropdownMenuItem(value: 'talent_creative', child: Text('Talent & Creative')),
              DropdownMenuItem(value: 'competitions', child: Text('Competitions & Hackathons')),
              DropdownMenuItem(value: 'events_experiences', child: Text('Events & Workshops')),
              DropdownMenuItem(value: 'internships_training', child: Text('Internships & Training')),
              DropdownMenuItem(value: 'jobs', child: Text('Jobs')),
              DropdownMenuItem(value: 'scholarships_programmes', child: Text('Scholarships')),
            ],
            onChanged: (v) => setState(() => _category = v ?? 'talent_creative'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _mode,
            decoration: const InputDecoration(labelText: 'Mode'),
            items: const [
              DropdownMenuItem(value: 'offline', child: Text('Offline (In-Person)')),
              DropdownMenuItem(value: 'online', child: Text('Online')),
              DropdownMenuItem(value: 'hybrid', child: Text('Hybrid')),
            ],
            onChanged: (v) => setState(() => _mode = v ?? 'offline'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _orgController,
            decoration: const InputDecoration(labelText: 'Organizer / Academy / Company *'),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _cityController,
                  decoration: const InputDecoration(labelText: 'City'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: TextField(
                  controller: _stateController,
                  decoration: const InputDecoration(labelText: 'State'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _sourceUrlController,
            keyboardType: TextInputType.url,
            decoration: const InputDecoration(labelText: 'Official Source URL (https://...) *'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _applyUrlController,
            keyboardType: TextInputType.url,
            decoration: const InputDecoration(labelText: 'Official Apply / Register URL (https://...)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _offlineContactController,
            decoration: const InputDecoration(labelText: 'Or Offline Venue / Contact Route'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _descController,
            maxLines: 4,
            decoration: const InputDecoration(labelText: 'Confirmed Description *'),
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _submitting ? null : _submit,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Text(_submitting ? 'Submitting...' : 'Submit for Verification'),
            ),
          ),
        ],
      ),
    );
  }
}
