"""Same math as js/logic.js, in Python. No FastAPI or database code here."""


def calculate_balances(member_ids: list[str], expenses: list[dict]) -> dict[str, float]:
    """Return {member_id: balance}. Positive = gets money, negative = owes.

    Each expense looks like:
        {"amount": 1200, "paid_by": "m2", "split_between": ["m1", "m2"]}
    """
    balances = {}
    for m in member_ids:
        balances[m] = 0
    for e in expenses:
        balances[e["paid_by"]]+=e["amount"]
        share = e["amount"]/len(e["split_between"])
        for i in e["split_between"]:
            balances[i]-=share
    for m in member_ids:
        balances[m] = round(balances[m]*100)/100
    return balances
    # TODO: translate your finished calculateBalances() from logic.js
    raise NotImplementedError


def settle_up(balances: dict[str, float]) -> list[dict]:
    """Return the fewest payments: [{"from": "m4", "to": "m3", "amount": 2000}, ...]"""
    # 1. split people into two lists, biggest amount first
    creditors = [{"id": i, "amount": value} for i, value in balances.items() if value > 0]
    debtors = [{"id": i, "amount": -value} for i, value in balances.items() if value < 0]
    creditors.sort(key=lambda person: person["amount"], reverse=True)
    debtors.sort(key=lambda person: person["amount"], reverse=True)

    # 2. the first debtor pays the first creditor, until one list is empty
    payments = []
    while len(creditors) > 0 and len(debtors) > 0:
        creditor = creditors[0]
        debtor = debtors[0]
        amount = round(min(creditor["amount"], debtor["amount"]), 2)

        if amount >= 0.01:
            payments.append({"from": debtor["id"], "to": creditor["id"], "amount": amount})

        creditor["amount"] -= amount
        debtor["amount"] -= amount

        # 3. anyone who is (almost) 0 is finished: take them off the list
        if creditor["amount"] < 0.01:
            creditors.pop(0)
        if debtor["amount"] < 0.01:
            debtors.pop(0)

    return payments
