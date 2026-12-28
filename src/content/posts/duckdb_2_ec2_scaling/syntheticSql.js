export const SYNTHETIC_SQL = {
    sum: `SELECT sum(amount_cents)
FROM sales;`,

    filter_amount: `SELECT count(*), sum(amount_cents)
FROM sales
WHERE amount_cents > 15000;`,

    filter_date: `SELECT count(*), sum(amount_cents)
FROM sales
WHERE transaction_ts >= TIMESTAMP '2025-10-01';`,

    group_category: `SELECT count(*), sum(total), max(total)
FROM (
    SELECT category_id, sum(amount_cents) AS total
    FROM sales
    GROUP BY category_id
);`,

    group_product: `SELECT count(*), sum(total), max(total)
FROM (
    SELECT product_id, sum(amount_cents) AS total
    FROM sales
    GROUP BY product_id
);`,

    group_account: `SELECT count(*), sum(total), max(total)
FROM (
    SELECT account_id, sum(amount_cents) AS total
    FROM sales
    GROUP BY account_id
);`,

    group_customer: `SELECT count(*), sum(total), max(total)
FROM (
    SELECT customer_id, sum(amount_cents) AS total
    FROM sales
    GROUP BY customer_id
);`,

    join_store: `SELECT count(*), sum(amount_cents * weight)
FROM sales
JOIN stores USING (store_id);`,

    join_external_store: `SELECT count(*), sum(amount_cents * weight)
FROM sales
JOIN stores USING (external_store_id);`,

    join_customer: `SELECT count(*), sum(amount_cents * weight)
FROM sales
JOIN customers USING (customer_id);`,

    distinct_category: `SELECT count(DISTINCT category_id)
FROM sales;`,

    distinct_customer: `SELECT count(DISTINCT customer_id)
FROM sales;`,

    sort: `SELECT count(*), sum(transaction_id), sum(amount_cents::DOUBLE)
FROM (
    SELECT transaction_id, amount_cents
    FROM sales
    ORDER BY amount_cents, transaction_id
);`,

    window: `SELECT count(*), max(rn), sum(rn * amount_cents)
FROM (
    SELECT
        amount_cents,
        row_number() OVER (
            PARTITION BY customer_id
            ORDER BY transaction_ts, transaction_id
        ) AS rn
    FROM sales
);`,

    jaro: `SELECT sum(jaro_winkler_similarity(a, b))
FROM name_pairs;`,

    tpch_all: `-- Sum of all 22 standard TPC-H benchmark queries (Q1–Q22)`,
};
