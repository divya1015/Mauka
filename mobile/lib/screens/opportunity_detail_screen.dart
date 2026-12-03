import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_client.dart';

class OpportunityDetailScreen extends StatefulWidget {
  final ApiClient api;
  final Map<String, dynamic> opportunity;

  const OpportunityDetailScreen({
    super.key,
    required this.api,
    required this.opportunity,
  });

  @override
  State<OpportunityDetailScreen> createState() => _OpportunityDetailScreenState();
}

class _OpportunityDetailScreenState extends State<OpportunityDetailScreen> {
  bool _saving = false;
  bool _applied = false;

  Future<void> _openUrl(String? rawUrl) async {
    if (rawUrl == null || rawUrl.trim().isEmpty) return;
    final uri = Uri.tryParse(rawUrl.trim());
    if (uri == null) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Invalid link URL')),
        );
      }
      return;
    }
    try {
      final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!launched && mounted) {
        await launchUrl(uri, mode: LaunchMode.platformDefault);
      }
    } catch (_) {
      if (mounted) {
        await Clipboard.setData(ClipboardData(text: uri.toString()));
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Could not open browser — link copied to clipboard!')),
          );
        }
      }
    }
  }

  Future<void> _saveListing() async {
    setState(() => _saving = true);
    try {
      await widget.api.saveOpportunity(widget.opportunity['_id'] as String);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Saved to your bookmarks')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _markApplied() async {
    setState(() => _saving = true);
    try {
      await widget.api.markApplied(widget.opportunity['_id'] as String);
      if (mounted) {
        setState(() => _applied = true);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Marked as Applied in your Saved tab!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _shareListing() async {
    final item = widget.opportunity;
    final link = (item['officialApplyUrl'] ?? item['sourceUrl'] ?? '').toString();
    final text = '${item['title'] ?? 'MAUKA Opportunity'} — ${item['organizationName'] ?? ''}\n$link';
    await Clipboard.setData(ClipboardData(text: text));
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Link copied! Paste on WhatsApp or anywhere to share.')),
      );
    }
  }

  Future<void> _reportListing() async {
    String reason = 'incorrect';
    final notesController = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Report Listing'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            DropdownButtonFormField<String>(
              initialValue: reason,
              items: const [
                DropdownMenuItem(value: 'incorrect', child: Text('Incorrect details')),
                DropdownMenuItem(value: 'expired', child: Text('Expired / Closed')),
                DropdownMenuItem(value: 'suspicious', child: Text('Suspicious / Fraud')),
                DropdownMenuItem(value: 'misleading', child: Text('Misleading')),
              ],
              onChanged: (v) => reason = v ?? 'incorrect',
            ),
            const SizedBox(height: 12),
            TextField(
              controller: notesController,
              decoration: const InputDecoration(labelText: 'Notes (optional)'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Submit')),
        ],
      ),
    );

    if (submitted == true) {
      try {
        await widget.api.reportOpportunity(
          opportunityId: widget.opportunity['_id'] as String,
          reason: reason,
          notes: notesController.text.trim(),
        );
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Report sent for admin review')),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
        }
      }
    }
    notesController.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.opportunity;
    final comp = (item['compensation'] as Map<String, dynamic>?)?['text'] ?? 'Not specified';
    final fees = (item['fees'] as Map<String, dynamic>?)?['text'] ?? 'Not specified';
    final eligibility = (item['eligibility'] as Map<String, dynamic>?)?['summary'] ?? 'Not specified';
    final applyUrl = item['officialApplyUrl'] as String?;
    final sourceUrl = item['sourceUrl'] as String?;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Opportunity Details'),
        actions: [
          IconButton(onPressed: _shareListing, icon: const Icon(Icons.share_outlined), tooltip: 'Share'),
          IconButton(onPressed: _saving ? null : _saveListing, icon: const Icon(Icons.bookmark_add_outlined)),
          IconButton(onPressed: _reportListing, icon: const Icon(Icons.flag_outlined)),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(item['title']?.toString() ?? '', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 6),
          Text(
            '${item['organizationName'] ?? 'Organizer'} · ${item['city'] ?? 'Not specified'}',
            style: const TextStyle(color: Colors.black54),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Mode: ${item['mode'] ?? 'Not specified'}'),
                  Text('Experience: ${item['experience'] ?? 'Not specified'}'),
                  Text('Compensation / Prize: $comp'),
                  Text('Fees: $fees'),
                  Text('Eligibility: $eligibility'),
                  if (item['deadline'] != null) Text('Deadline: ${item['deadline']}'),
                  if (item['lastVerifiedAt'] != null) Text('Last verified: ${item['lastVerifiedAt']}'),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          const Text('Description', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 6),
          Text(item['description']?.toString() ?? ''),
          const SizedBox(height: 20),
          if (applyUrl != null && applyUrl.isNotEmpty)
            FilledButton.icon(
              onPressed: () => _openUrl(applyUrl),
              icon: const Icon(Icons.open_in_new),
              label: const Text('Apply on Official Website'),
            ),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            onPressed: _saving || _applied ? null : _markApplied,
            icon: Icon(_applied ? Icons.check_circle : Icons.task_alt),
            label: Text(_applied ? 'Marked as Applied ✓' : 'Mark as Applied'),
          ),
          if (item['offlineContactRoute'] != null)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text('Offline Application: ${item['offlineContactRoute']}'),
            ),
          if (sourceUrl != null && sourceUrl.isNotEmpty)
            TextButton(
              onPressed: () => _openUrl(sourceUrl),
              child: const Text('View Verified Source'),
            ),
          const SizedBox(height: 12),
          const Text(
            'Safety tip: Never pay unverified recruiters. Always verify fees on the official source.',
            style: TextStyle(fontSize: 12, color: Colors.black54),
          ),
        ],
      ),
    );
  }
}
