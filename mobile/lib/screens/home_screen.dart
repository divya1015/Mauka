import 'package:flutter/material.dart';
import '../services/api_client.dart';
import 'edit_preferences_screen.dart';
import 'location_picker_sheet.dart';
import 'map_screen.dart';
import 'notifications_screen.dart';
import 'opportunity_detail_screen.dart';
import 'submit_opportunity_screen.dart';

class HomeScreen extends StatefulWidget {
  final ApiClient api;
  final VoidCallback onLogout;

  const HomeScreen({super.key, required this.api, required this.onLogout});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tabIndex = 0;
  bool _loading = true;
  bool _initializedLocation = false;
  String? _error;
  String? _selectedCategory;
  String? _selectedMode;
  String _savedFilter = 'all';
  bool _forMySkills = true;
  bool _closingSoon = false;
  String? _selectedState;
  List<String> _selectedCities = [];
  String _searchQuery = '';
  List<dynamic> _categories = [];
  List<dynamic> _indiaLocations = [];
  List<dynamic> _opportunities = [];
  List<dynamic> _saved = [];
  List<dynamic> _notifications = [];
  Map<String, dynamic>? _profile;

  @override
  void initState() {
    super.initState();
    _loadInitial();
  }

  Future<void> _loadInitial() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final me = await widget.api.getMe();
      if (!_initializedLocation) {
        final userCity = (me['user'] as Map<String, dynamic>?)?['city']?.toString().trim();
        if (userCity != null && userCity.isNotEmpty) {
          _selectedCities = [userCity];
        }
        _initializedLocation = true;
      }

      final results = await Future.wait([
        widget.api.getCategories(),
        widget.api.getIndiaLocations(),
        widget.api.getOpportunities(
          category: _selectedCategory,
          q: _searchQuery,
          state: _selectedState,
          city: _selectedCities.isEmpty ? null : _selectedCities.join(','),
          mode: _selectedMode,
          forMySkills: _forMySkills,
          closingSoon: _closingSoon,
        ),
        widget.api.getSavedOpportunities(),
        widget.api.getNotifications(),
      ]);
      if (!mounted) return;
      setState(() {
        _profile = me;
        _categories = results[0];
        _indiaLocations = results[1];
        _opportunities = results[2];
        _saved = results[3];
        _notifications = results[4];
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _refreshFeed() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await widget.api.getOpportunities(
        category: _selectedCategory,
        q: _searchQuery,
        state: _selectedState,
        city: _selectedCities.isEmpty ? null : _selectedCities.join(','),
        mode: _selectedMode,
        forMySkills: _forMySkills,
        closingSoon: _closingSoon,
      );
      if (mounted) setState(() => _opportunities = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String get _cityLabel {
    if (_selectedCities.isNotEmpty) {
      if (_selectedCities.length == 1) return _selectedCities.first;
      return '${_selectedCities.first} +${_selectedCities.length - 1}';
    }
    if (_selectedState != null && _selectedState!.isNotEmpty) return _selectedState!;
    return 'All India';
  }

  Future<void> _pickCity() async {
    final result = await showModalBottomSheet<LocationSelection>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => LocationPickerSheet(
        indiaStates: _indiaLocations,
        initialState: _selectedState,
        initialCities: _selectedCities,
      ),
    );

    if (result == null) return;
    setState(() {
      _selectedState = result.state;
      _selectedCities = result.cities;
    });
    if (_selectedCities.length == 1) {
      try {
        await widget.api.updateProfile({
          'city': _selectedCities.first,
          if (_selectedState != null) 'state': _selectedState,
        });
      } catch (_) {}
    }
    await _refreshFeed();
  }

  (String, Color) _categoryMeta(String? id) {
    switch (id) {
      case 'competitions':
        return ('Competition', const Color(0xFF7C3AED));
      case 'jobs':
        return ('Job', const Color(0xFF2563EB));
      case 'internships_training':
        return ('Internship', const Color(0xFF0D9488));
      case 'talent_creative':
        return ('Talent', const Color(0xFFDB2777));
      case 'events_experiences':
        return ('Event', const Color(0xFFD97706));
      case 'scholarships_programmes':
        return ('Scholarship', const Color(0xFF16A34A));
      default:
        return ('Opportunity', const Color(0xFF475569));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: Image.asset(
                'assets/images/mauka-logo.png',
                width: 28,
                height: 28,
                fit: BoxFit.cover,
              ),
            ),
            const SizedBox(width: 8),
            const Text(
              'MAUKA',
              style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 0.6, color: Color(0xFF3B4CCA)),
            ),
            const SizedBox(width: 10),
            InkWell(
              onTap: _pickCity,
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.location_on, size: 14, color: Color(0xFF3B4CCA)),
                    const SizedBox(width: 4),
                    Text(
                      _cityLabel,
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF3B4CCA)),
                    ),
                    const Icon(Icons.keyboard_arrow_down, size: 16, color: Color(0xFF3B4CCA)),
                  ],
                ),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => MapScreen(api: widget.api, opportunities: _opportunities),
              ),
            ),
            icon: const Icon(Icons.map_outlined),
            tooltip: 'Map View',
          ),
          IconButton(
            onPressed: _openNotifications,
            icon: Badge(
              isLabelVisible: _notifications.any((n) => n['isRead'] != true),
              label: Text('${_notifications.where((n) => n['isRead'] != true).length}'),
              child: const Icon(Icons.notifications_outlined),
            ),
            tooltip: 'Notifications',
          ),
          IconButton(onPressed: _loadInitial, icon: const Icon(Icons.refresh_rounded), tooltip: 'Refresh'),
        ],
      ),
      floatingActionButton: _tabIndex == 0
          ? FloatingActionButton.extended(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => SubmitOpportunityScreen(api: widget.api)),
              ),
              icon: const Icon(Icons.add),
              label: const Text('Submit'),
            )
          : null,
      body: _tabIndex == 0
          ? _buildFeedTab()
          : _tabIndex == 1
              ? _buildSavedTab()
              : _buildProfileTab(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        backgroundColor: Colors.white,
        onDestinationSelected: (i) => setState(() => _tabIndex = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.explore_outlined), selectedIcon: Icon(Icons.explore), label: 'Discover'),
          NavigationDestination(icon: Icon(Icons.bookmark_outline), selectedIcon: Icon(Icons.bookmark), label: 'Saved'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }

  Widget _buildFeedTab() {
    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: Column(
            children: [
              TextField(
                decoration: InputDecoration(
                  hintText: 'Search jobs, hackathons, workshops...',
                  prefixIcon: const Icon(Icons.search),
                  isDense: true,
                  fillColor: const Color(0xFFF1F5F9),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide.none,
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide.none,
                  ),
                ),
                onSubmitted: (val) {
                  _searchQuery = val.trim();
                  _refreshFeed();
                },
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 38,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: const Text('All'),
                        selected: _selectedCategory == null && !_forMySkills && !_closingSoon && _selectedMode == null,
                        onSelected: (_) {
                          _selectedCategory = null;
                          _selectedMode = null;
                          _forMySkills = false;
                          _closingSoon = false;
                          _refreshFeed();
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: FilterChip(
                        avatar: const Icon(Icons.auto_awesome, size: 16),
                        label: const Text('For My Skills'),
                        selected: _forMySkills,
                        onSelected: (selected) {
                          _forMySkills = selected;
                          _refreshFeed();
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: FilterChip(
                        avatar: const Icon(Icons.schedule, size: 16),
                        label: const Text('Closing Soon'),
                        selected: _closingSoon,
                        onSelected: (selected) {
                          _closingSoon = selected;
                          _refreshFeed();
                        },
                      ),
                    ),
                    for (final m in [('online', 'Online'), ('offline', 'Offline'), ('hybrid', 'Hybrid')])
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(m.$2),
                          selected: _selectedMode == m.$1,
                          onSelected: (selected) {
                            _selectedMode = selected ? m.$1 : null;
                            _refreshFeed();
                          },
                        ),
                      ),
                    ..._categories.map((cat) {
                      final id = cat['id'] as String;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(cat['label'] as String),
                          selected: _selectedCategory == id,
                          onSelected: (_) {
                            _selectedCategory = id;
                            _refreshFeed();
                          },
                        ),
                      );
                    }),
                  ],
                ),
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
                            FilledButton(onPressed: _refreshFeed, child: const Text('Retry')),
                          ],
                        ),
                      ),
                    )
                  : _opportunities.isEmpty
                      ? Center(
                          child: Padding(
                            padding: const EdgeInsets.all(24),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Text(
                                  'No opportunities matched your current filters.\nTry showing all or updating your skills.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(color: Color(0xFF64748B)),
                                ),
                                if (_forMySkills || _selectedCategory != null) ...[
                                  const SizedBox(height: 12),
                                  OutlinedButton(
                                    onPressed: () {
                                      _forMySkills = false;
                                      _selectedCategory = null;
                                      _refreshFeed();
                                    },
                                    child: const Text('Show All Opportunities'),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        )
                      : RefreshIndicator(
                          onRefresh: _refreshFeed,
                          child: ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _opportunities.length,
                            itemBuilder: (context, idx) => _buildOpportunityCard(
                              _opportunities[idx] as Map<String, dynamic>,
                            ),
                          ),
                        ),
        ),
      ],
    );
  }

  Widget _buildOpportunityCard(Map<String, dynamic> item) {
    final (catLabel, catColor) = _categoryMeta(item['category']?.toString());
    final matched = item['matchedUserSkills'] == true;
    final compText = (item['compensation'] as Map<String, dynamic>?)?['text']?.toString();
    final hasComp = compText != null && compText.isNotEmpty && compText != 'Not specified';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => OpportunityDetailScreen(api: widget.api, opportunity: item),
          ),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: catColor.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      catLabel,
                      style: TextStyle(color: catColor, fontSize: 12, fontWeight: FontWeight.w600),
                    ),
                  ),
                  if (matched) ...[
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: const Color(0xFFDCFCE7),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: const Text(
                        '★ Matches you',
                        style: TextStyle(color: Color(0xFF166534), fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                  if (item['_appliedStatus'] == true) ...[
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: const Color(0xFFDBEAFE),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: const Text(
                        'Applied ✓',
                        style: TextStyle(color: Color(0xFF1E40AF), fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                  const Spacer(),
                  const Icon(Icons.verified, size: 16, color: Color(0xFF16A34A)),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                item['title']?.toString() ?? '',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 4),
              Text(
                item['organizationName']?.toString() ?? 'Organizer',
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: Color(0xFF475569)),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 12,
                runSpacing: 6,
                children: [
                  _metaChip(Icons.location_on_outlined, item['city']?.toString() ?? 'Not specified'),
                  if (item['mode'] != null && item['mode'] != 'not_specified')
                    _metaChip(Icons.public, item['mode'].toString()),
                  if (hasComp) _metaChip(Icons.payments_outlined, compText),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _metaChip(IconData icon, String text) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: const Color(0xFF64748B)),
        const SizedBox(width: 4),
        Text(text, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
      ],
    );
  }

  Widget _buildSavedTab() {
    final filtered = _saved.where((entry) {
      if (_savedFilter == 'applied') return entry['status'] == 'applied';
      if (_savedFilter == 'saved') return entry['status'] != 'applied';
      return true;
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Row(
            children: [
              for (final f in [('all', 'All'), ('saved', 'Saved'), ('applied', 'Applied ✓')])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(f.$2),
                    selected: _savedFilter == f.$1,
                    onSelected: (_) => setState(() => _savedFilter = f.$1),
                  ),
                ),
            ],
          ),
        ),
        Expanded(
          child: filtered.isEmpty
              ? const Center(
                  child: Text(
                    'No items in this list yet.\nBookmark or mark opportunities as Applied.',
                    textAlign: TextAlign.center,
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: filtered.length,
                  itemBuilder: (context, idx) {
                    final entry = filtered[idx] as Map<String, dynamic>;
                    final opp = entry['opportunity'] as Map<String, dynamic>?;
                    if (opp == null) return const SizedBox.shrink();
                    final isApplied = entry['status'] == 'applied';
                    final oppWithBadge = isApplied ? {...opp, '_appliedStatus': true} : opp;
                    return Stack(
                      children: [
                        _buildOpportunityCard(oppWithBadge),
                        Positioned(
                          right: 8,
                          bottom: 18,
                          child: IconButton(
                            icon: const Icon(Icons.bookmark_remove_outlined, color: Color(0xFF64748B)),
                            tooltip: 'Remove',
                            onPressed: () async {
                              await widget.api.removeSavedOpportunity(opp['_id'].toString());
                              await _loadInitial();
                            },
                          ),
                        ),
                      ],
                    );
                  },
                ),
        ),
      ],
    );
  }

  Future<void> _openNotifications() async {
    await Navigator.push<void>(
      context,
      MaterialPageRoute(builder: (_) => NotificationsScreen(api: widget.api)),
    );
    await _loadInitial();
  }

  void _showPrivacyAndTerms() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Privacy Policy & Terms'),
        content: const SingleChildScrollView(
          child: Text(
            'MAUKA collects only the profile details needed to personalize opportunities (name, email, city, skills/interests). '
            'Gender is optional. We never share your personal details with third-party organizers without your consent.\n\n'
            'Safety Notice: MAUKA lists opportunities from verified sources and redirects you to official application links. '
            'Never pay unverified recruiters or suspicious fees.',
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Close')),
        ],
      ),
    );
  }

  Future<void> _confirmDeleteAccount() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Account?'),
        content: const Text('This permanently deletes your MAUKA profile, preferences, saved opportunities, and notifications.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626)),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete Forever'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await widget.api.deleteAccount();
      widget.onLogout();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  Widget _buildProfileTab() {
    final user = _profile?['user'] as Map<String, dynamic>?;
    final prefs = _profile?['preferences'] as Map<String, dynamic>?;
    final name = user?['name']?.toString() ?? 'MAUKA User';
    final initials = name.trim().isNotEmpty ? name.trim()[0].toUpperCase() : 'M';
    final skills = <String>{
      ...((prefs?['interests'] as List<dynamic>? ?? []).map((e) => e.toString())),
      ...((prefs?['skills'] as List<dynamic>? ?? []).map((e) => e.toString())),
    }.toList();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: const Color(0xFF3B4CCA),
                  child: Text(initials, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      Text(user?['email']?.toString() ?? '', style: const TextStyle(color: Color(0xFF64748B), fontSize: 13)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Primary Goal: ${prefs?['primaryGoal'] ?? 'everything'}', style: const TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                Text('Active Filter: $_cityLabel', style: const TextStyle(color: Color(0xFF475569))),
                const SizedBox(height: 12),
                const Text('Skills & Interests', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),
                if (skills.isEmpty)
                  const Text('None selected yet', style: TextStyle(color: Color(0xFF64748B)))
                else
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: skills.map((s) => Chip(label: Text(s, style: const TextStyle(fontSize: 12)))).toList(),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: () async {
            final updated = await Navigator.push<bool>(
              context,
              MaterialPageRoute(
                builder: (_) => EditPreferencesScreen(
                  api: widget.api,
                  user: user,
                  preferences: prefs,
                ),
              ),
            );
            if (updated == true) {
              setState(() {
                _forMySkills = true;
                _selectedCategory = null;
                _tabIndex = 0;
              });
              await _loadInitial();
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Feed updated for your selected goal & skills!')),
                );
              }
            }
          },
          icon: const Icon(Icons.edit_outlined),
          label: const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: Text('Edit Profile, Skills & Preferences'),
          ),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          onPressed: _pickCity,
          icon: const Icon(Icons.location_on_outlined),
          label: const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: Text('Change / Multi-Select Locations'),
          ),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          onPressed: widget.onLogout,
          icon: const Icon(Icons.logout, color: Color(0xFFDC2626)),
          label: const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: Text('Logout', style: TextStyle(color: Color(0xFFDC2626))),
          ),
        ),
        const SizedBox(height: 10),
        TextButton.icon(
          onPressed: _showPrivacyAndTerms,
          icon: const Icon(Icons.privacy_tip_outlined, size: 18),
          label: const Text('Privacy Policy & Terms'),
        ),
        TextButton.icon(
          onPressed: _confirmDeleteAccount,
          icon: const Icon(Icons.delete_outline, size: 18, color: Color(0xFFDC2626)),
          label: const Text('Delete Account', style: TextStyle(color: Color(0xFFDC2626))),
        ),
      ],
    );
  }
}
