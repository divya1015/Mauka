import 'package:flutter/material.dart';
import '../services/api_client.dart';
import 'opportunity_detail_screen.dart';

class NotificationsScreen extends StatefulWidget {
  final ApiClient api;

  const NotificationsScreen({super.key, required this.api});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  bool _loading = true;
  bool _unreadOnly = false;
  String? _error;
  List<dynamic> _items = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await widget.api.getNotifications();
      if (mounted) setState(() => _items = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markAllRead() async {
    try {
      await widget.api.markAllNotificationsRead();
      if (!mounted) return;
      setState(() {
        _items = _items.map((n) => {...(n as Map<String, dynamic>), 'isRead': true}).toList();
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  Future<void> _onTapNotification(Map<String, dynamic> item) async {
    final id = item['_id']?.toString();
    final unread = item['isRead'] != true;
    if (unread && id != null) {
      try {
        await widget.api.markNotificationRead(id);
        if (mounted) {
          setState(() => item['isRead'] = true);
        }
      } catch (_) {}
    }

    final oppId = item['opportunity']?.toString();
    if (oppId != null && oppId.isNotEmpty) {
      try {
        final opp = await widget.api.getOpportunityById(oppId);
        if (mounted) {
          await Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => OpportunityDetailScreen(api: widget.api, opportunity: opp),
            ),
          );
        }
      } catch (_) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('This opportunity may have expired or been removed.')),
          );
        }
      }
    }
  }

  (IconData, Color) _iconForType(String? type) {
    switch (type) {
      case 'deadline_reminder':
        return (Icons.schedule_rounded, const Color(0xFFD97706));
      case 'new_opportunity':
        return (Icons.auto_awesome, const Color(0xFF3B4CCA));
      default:
        return (Icons.notifications_outlined, const Color(0xFF475569));
    }
  }

  @override
  Widget build(BuildContext context) {
    final unreadCount = _items.where((n) => (n as Map<String, dynamic>)['isRead'] != true).length;
    final visible = _unreadOnly
        ? _items.where((n) => (n as Map<String, dynamic>)['isRead'] != true).toList()
        : _items;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (unreadCount > 0)
            TextButton(
              onPressed: _markAllRead,
              child: const Text('Mark all read'),
            ),
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh_rounded)),
        ],
      ),
      body: Column(
        children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Row(
              children: [
                ChoiceChip(
                  label: Text('All (${_items.length})'),
                  selected: !_unreadOnly,
                  onSelected: (_) => setState(() => _unreadOnly = false),
                ),
                const SizedBox(width: 8),
                ChoiceChip(
                  label: Text('Unread ($unreadCount)'),
                  selected: _unreadOnly,
                  onSelected: (_) => setState(() => _unreadOnly = true),
                ),
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(_error!, textAlign: TextAlign.center),
                              const SizedBox(height: 12),
                              FilledButton(onPressed: _load, child: const Text('Retry')),
                            ],
                          ),
                        ),
                      )
                    : visible.isEmpty
                        ? Center(
                            child: Padding(
                              padding: const EdgeInsets.all(28),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.notifications_none_rounded, size: 52, color: Color(0xFF94A3B8)),
                                  const SizedBox(height: 12),
                                  Text(
                                    _unreadOnly
                                        ? 'No unread notifications.'
                                        : 'No notifications yet.\nSave opportunities to get deadline reminders and updates here.',
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(color: Color(0xFF64748B)),
                                  ),
                                ],
                              ),
                            ),
                          )
                        : RefreshIndicator(
                            onRefresh: _load,
                            child: ListView.builder(
                              padding: const EdgeInsets.all(16),
                              itemCount: visible.length,
                              itemBuilder: (context, idx) {
                                final item = visible[idx] as Map<String, dynamic>;
                                final unread = item['isRead'] != true;
                                final (icon, color) = _iconForType(item['type']?.toString());
                                final createdAt = item['createdAt']?.toString();
                                final dateLabel = createdAt != null && createdAt.length >= 10
                                    ? createdAt.substring(0, 10)
                                    : '';

                                return Card(
                                  margin: const EdgeInsets.only(bottom: 10),
                                  color: unread ? const Color(0xFFF5F7FF) : Colors.white,
                                  child: ListTile(
                                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                    leading: CircleAvatar(
                                      backgroundColor: color.withValues(alpha: 0.12),
                                      child: Icon(icon, color: color, size: 20),
                                    ),
                                    title: Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            item['title']?.toString() ?? 'Notification',
                                            style: TextStyle(
                                              fontWeight: unread ? FontWeight.w700 : FontWeight.w600,
                                            ),
                                          ),
                                        ),
                                        if (unread)
                                          Container(
                                            width: 8,
                                            height: 8,
                                            decoration: const BoxDecoration(
                                              color: Color(0xFF3B4CCA),
                                              shape: BoxShape.circle,
                                            ),
                                          ),
                                      ],
                                    ),
                                    subtitle: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        const SizedBox(height: 4),
                                        Text(item['message']?.toString() ?? ''),
                                        if (dateLabel.isNotEmpty) ...[
                                          const SizedBox(height: 4),
                                          Text(
                                            dateLabel,
                                            style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
                                          ),
                                        ],
                                      ],
                                    ),
                                    onTap: () => _onTapNotification(item),
                                  ),
                                );
                              },
                            ),
                          ),
          ),
        ],
      ),
    );
  }
}
