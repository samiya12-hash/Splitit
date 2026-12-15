# Run from the project folder:   pytest
from backend.logic import calculate_balances, settle_up

TRIP_MEMBERS = ["m1", "m2", "m3", "m4"]
TRIP_EXPENSES = [
    {"amount": 2000, "paid_by": "m1", "split_between": TRIP_MEMBERS},
    {"amount": 4800, "paid_by": "m3", "split_between": TRIP_MEMBERS},
    {"amount": 1200, "paid_by": "m2", "split_between": TRIP_MEMBERS},
]


def test_trip_balances():
    balances = calculate_balances(TRIP_MEMBERS, TRIP_EXPENSES)
    assert balances == {"m1": 0, "m2": -800, "m3": 2800, "m4": -2000}


def test_trip_settle_up():
    balances = calculate_balances(TRIP_MEMBERS, TRIP_EXPENSES)
    assert settle_up(balances) == [
        {"from": "m4", "to": "m3", "amount": 2000},
        {"from": "m2", "to": "m3", "amount": 800},
    ]


def test_partial_split():
    expenses = [
        {"amount": 900, "paid_by": "a", "split_between": ["a", "b", "c"]},
        {"amount": 300, "paid_by": "b", "split_between": ["b", "c"]},
    ]
    balances = calculate_balances(["a", "b", "c"], expenses)
    assert balances == {"a": 600, "b": -150, "c": -450}
    assert settle_up(balances) == [
        {"from": "c", "to": "a", "amount": 450},
        {"from": "b", "to": "a", "amount": 150},
    ]


def test_rounding():
    expenses = [{"amount": 1000, "paid_by": "x", "split_between": ["x", "y", "z"]}]
    assert calculate_balances(["x", "y", "z"], expenses) == {
        "x": 666.67, "y": -333.33, "z": -333.33,
    }


def test_nothing_to_settle():
    assert settle_up(calculate_balances(["a", "b"], [])) == []
