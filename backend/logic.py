"""Same math as js/logic.js, in Python. No FastAPI or database code here."""


def calculate_balances(member_ids: list[str], expenses: list[dict]) -> dict[str, float]:
    """Return {member_id: balance}. Positive = gets money, negative = owes.

    Each expense looks like:
        {"amount": 1200, "paid_by": "m2", "split_between": ["m1", "m2"]}
    """
    # TODO: translate your finished calculateBalances() from logic.js
    raise NotImplementedError


def settle_up(balances: dict[str, float]) -> list[dict]:
    """Return the fewest payments: [{"from": "m4", "to": "m3", "amount": 2000}, ...]"""
    # TODO: translate your finished settleUp() from logic.js
    raise NotImplementedError
