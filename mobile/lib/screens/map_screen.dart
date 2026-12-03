import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../services/api_client.dart';
import 'opportunity_detail_screen.dart';

class MapScreen extends StatelessWidget {
  final ApiClient api;
  final List<dynamic> opportunities;

  const MapScreen({
    super.key,
    required this.api,
    required this.opportunities,
  });

  static const Map<String, LatLng> _cityCoords = {
    'jaipur': LatLng(26.9124, 75.7873),
    'jodhpur': LatLng(26.2389, 73.0243),
    'udaipur': LatLng(24.5854, 73.7125),
    'kota': LatLng(25.2138, 75.8648),
    'ajmer': LatLng(26.4499, 74.6399),
    'bikaner': LatLng(28.0229, 73.3119),
    'new delhi': LatLng(28.6139, 77.2090),
    'delhi ncr': LatLng(28.6139, 77.2090),
    'delhi': LatLng(28.6139, 77.2090),
    'mumbai': LatLng(19.0760, 72.8777),
    'pune': LatLng(18.5204, 73.8567),
    'bengaluru': LatLng(12.9716, 77.5946),
    'bangalore': LatLng(12.9716, 77.5946),
    'hyderabad': LatLng(17.3850, 78.4867),
    'ahmedabad': LatLng(23.0225, 72.5714),
    'chennai': LatLng(13.0827, 80.2707),
    'kolkata': LatLng(22.5726, 88.3639),
    'chandigarh': LatLng(30.7333, 76.7794),
    'indore': LatLng(22.7196, 75.8577),
    'lucknow': LatLng(26.8467, 80.9462),
    'bhopal': LatLng(23.2599, 77.4126),
    'patna': LatLng(25.5941, 85.1376),
    'surat': LatLng(21.1702, 72.8311),
  };

  LatLng? _coordsForCity(String? rawCity) {
    if (rawCity == null || rawCity.isEmpty) return null;
    final lower = rawCity.toLowerCase();
    for (final entry in _cityCoords.entries) {
      if (lower.contains(entry.key)) {
        return entry.value;
      }
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final mapped = <({Map<String, dynamic> opp, LatLng point})>[];
    for (var i = 0; i < opportunities.length; i++) {
      final item = opportunities[i] as Map<String, dynamic>;
      final base = _coordsForCity(item['city']?.toString());
      if (base != null) {
        // Small deterministic offset so multiple listings in one city don't overlap on one dot
        final offset = (i % 7 - 3) * 0.008;
        mapped.add((
          opp: item,
          point: LatLng(base.latitude + offset, base.longitude + offset),
        ));
      }
    }

    final initialCenter = mapped.isNotEmpty ? mapped.first.point : const LatLng(26.9124, 75.7873);

    return Scaffold(
      appBar: AppBar(
        title: Text('Opportunity Map (${mapped.length} pinned)'),
      ),
      body: FlutterMap(
        options: MapOptions(
          initialCenter: initialCenter,
          initialZoom: mapped.length == 1 ? 11 : 5.2,
        ),
        children: [
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            userAgentPackageName: 'com.mauka.app.mauka_mobile',
          ),
          MarkerLayer(
            markers: mapped.map((entry) {
              return Marker(
                point: entry.point,
                width: 40,
                height: 40,
                child: GestureDetector(
                  onTap: () => showModalBottomSheet<void>(
                    context: context,
                    shape: const RoundedRectangleBorder(
                      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
                    ),
                    builder: (ctx) => SafeArea(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Text(
                              entry.opp['title']?.toString() ?? '',
                              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              '${entry.opp['organizationName'] ?? ''} · ${entry.opp['city'] ?? ''}',
                              style: const TextStyle(color: Color(0xFF64748B)),
                            ),
                            const SizedBox(height: 16),
                            FilledButton(
                              onPressed: () {
                                Navigator.pop(ctx);
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => OpportunityDetailScreen(
                                      api: api,
                                      opportunity: entry.opp,
                                    ),
                                  ),
                                );
                              },
                              child: const Text('View Opportunity Details'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  child: const Icon(
                    Icons.location_pin,
                    color: Color(0xFF3B4CCA),
                    size: 38,
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}
