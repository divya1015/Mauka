import 'package:flutter/material.dart';

class LocationSelection {
  final String? state;
  final List<String> cities;

  const LocationSelection({this.state, this.cities = const []});
}

class LocationPickerSheet extends StatefulWidget {
  final List<dynamic> indiaStates;
  final String? initialState;
  final List<String> initialCities;

  const LocationPickerSheet({
    super.key,
    required this.indiaStates,
    required this.initialState,
    required this.initialCities,
  });

  @override
  State<LocationPickerSheet> createState() => _LocationPickerSheetState();
}

class _LocationPickerSheetState extends State<LocationPickerSheet> {
  String? _selectedState;
  late Set<String> _selectedCities;
  final TextEditingController _customCityController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _selectedState = widget.initialState;
    _selectedCities = Set<String>.from(widget.initialCities);
  }

  @override
  void dispose() {
    _customCityController.dispose();
    super.dispose();
  }

  List<String> get _availableCities {
    if (_selectedState == null || _selectedState!.isEmpty) {
      final popular = <String>{'Jaipur', 'Delhi NCR', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Pune', 'Kota', 'Udaipur'};
      popular.addAll(_selectedCities);
      return popular.toList();
    }
    final match = widget.indiaStates.cast<Map<String, dynamic>>().where((s) => s['state'] == _selectedState);
    final base = match.isNotEmpty
        ? (match.first['cities'] as List<dynamic>).map((c) => c.toString()).toSet()
        : <String>{};
    base.addAll(_selectedCities);
    return base.toList();
  }

  void _addCustomCity() {
    final city = _customCityController.text.trim();
    if (city.isEmpty) return;
    setState(() {
      _selectedCities.add(city);
      _customCityController.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    final stateNames = widget.indiaStates.map((s) => s['state'].toString()).toList();
    final cities = _availableCities;

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(20, 20, 20, 20 + MediaQuery.of(context).viewInsets.bottom),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('India Location Filter', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  TextButton(
                    onPressed: () => setState(() {
                      _selectedState = null;
                      _selectedCities.clear();
                    }),
                    child: const Text('All India'),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String?>(
                initialValue: stateNames.contains(_selectedState) ? _selectedState : null,
                decoration: const InputDecoration(
                  labelText: 'Select State / UT',
                  prefixIcon: Icon(Icons.map_outlined),
                ),
                items: [
                  const DropdownMenuItem<String?>(value: null, child: Text('All India (All States)')),
                  ...stateNames.map((name) => DropdownMenuItem<String?>(value: name, child: Text(name))),
                ],
                onChanged: (val) {
                  setState(() {
                    _selectedState = val;
                    _selectedCities.clear();
                  });
                },
              ),
              const SizedBox(height: 14),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    _selectedState == null ? 'Popular & Selected Cities' : 'Cities in $_selectedState',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                  if (_selectedState != null && cities.isNotEmpty)
                    TextButton(
                      onPressed: () => setState(() => _selectedCities.addAll(cities)),
                      child: const Text('Select All'),
                    ),
                ],
              ),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: cities.map((city) {
                  final isSelected = _selectedCities.contains(city);
                  return FilterChip(
                    label: Text(city),
                    selected: isSelected,
                    onSelected: (checked) {
                      setState(() {
                        if (checked) {
                          _selectedCities.add(city);
                        } else {
                          _selectedCities.remove(city);
                        }
                      });
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _customCityController,
                      decoration: const InputDecoration(
                        hintText: 'Add any city/town in India...',
                        isDense: true,
                      ),
                      onSubmitted: (_) => _addCustomCity(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(onPressed: _addCustomCity, child: const Text('Add')),
                ],
              ),
              const SizedBox(height: 18),
              FilledButton(
                onPressed: () => Navigator.pop(
                  context,
                  LocationSelection(state: _selectedState, cities: _selectedCities.toList()),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: Text(
                    _selectedCities.isNotEmpty
                        ? 'Apply (${_selectedCities.length} ${_selectedCities.length == 1 ? 'city' : 'cities'})'
                        : (_selectedState != null ? 'Show all in $_selectedState' : 'Show All India'),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
