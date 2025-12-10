import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';
import '../models/expense.dart';
import '../database/hive_db.dart';

class ExpenseProvider with ChangeNotifier {
  final HiveDB _db = HiveDB();
  final uuid = Uuid();

  List<Expense> _expenses = [];
  List<Expense> get expenses => _expenses;

  // Load from DB
  void loadExpenses() {
    _expenses = _db.getExpenses();
    notifyListeners();
  }

  // Add
  Future<void> addExpense(String title, double amount, String category) async {
    Expense exp = Expense(
      id: uuid.v4(),
      title: title,
      amount: amount,
      category: category,
      date: DateTime.now(),
    );

    await _db.addExpense(exp);
    loadExpenses();
  }

  // Update
  Future<void> updateExpense(Expense expense) async {
    await _db.updateExpense(expense);
    loadExpenses();
  }

  // Delete
  Future<void> deleteExpense(String id) async {
    await _db.deleteExpense(id);
    loadExpenses();
  }

  Future<void> clearAll() async {
    await _db.clearAll(); // call method from HiveDB
    _expenses.clear();
    notifyListeners();
  }
}
