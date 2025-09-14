(define-constant ERR_INVALID_HASH u100)
(define-constant ERR_DUPLICATE u101)
(define-constant ERR_NOT_OWNER u102)
(define-constant ERR_INVALID_ID u103)
(define-constant ERR_NOT_AUTHORIZED u104)
(define-constant ERR_INVALID_ADDRESS u105)
(define-constant ERR_INVALID_DESCRIPTION u106)
(define-constant ERR_ALREADY_INACTIVE u107)
(define-constant ERR_NOT_ACTIVE u108)

(define-map properties
    { property-id: uint }
    { owner: principal, tour-hash: (buff 32), address: (string-utf8 256), description: (string-utf8 500), timestamp: uint, active: bool }
)

(define-data-var property-counter uint u0)
(define-data-var admin principal tx-sender)
(define-data-var max-properties uint u10000)
(define-data-var registration-fee uint u500)

(define-map properties-by-hash
    { tour-hash: (buff 32) }
    { property-id: uint }
)

(define-read-only (get-property (property-id uint))
    (map-get? properties { property-id: property-id })
)

(define-read-only (get-property-by-hash (tour-hash (buff 32)))
    (let
        (
            (id (map-get? properties-by-hash { tour-hash: tour-hash }))
        )
        (match id
            property-id (map-get? properties { property-id: property-id })
            none
        )
    )
)

(define-read-only (get-next-property-id)
    (var-get property-counter)
)

(define-read-only (is-admin (user principal))
    (is-eq user (var-get admin))
)

(define-private (validate-hash (tour-hash (buff 32)))
    (if (and (> (len tour-hash) u0) (is-eq (len tour-hash) u32))
        (ok true)
        (err ERR_INVALID_HASH))
)

(define-private (validate-address (prop-address (string-utf8 256)))
    (if (and (> (len prop-address) u0) (<= (len prop-address) u256))
        (ok true)
        (err ERR_INVALID_ADDRESS))
)

(define-private (validate-description (description (string-utf8 500)))
    (if (and (> (len description) u0) (<= (len description) u500))
        (ok true)
        (err ERR_INVALID_DESCRIPTION))
)

(define-public (set-admin (new-admin principal))
    (begin
        (asserts! (is-admin tx-sender) (err ERR_NOT_AUTHORIZED))
        (var-set admin new-admin)
        (ok true)
    )
)

(define-public (set-registration-fee (new-fee uint))
    (begin
        (asserts! (is-admin tx-sender) (err ERR_NOT_AUTHORIZED))
        (var-set registration-fee new-fee)
        (ok true)
    )
)

(define-public (set-max-properties (new-max uint))
    (begin
        (asserts! (is-admin tx-sender) (err ERR_NOT_AUTHORIZED))
        (asserts! (> new-max u0) (err ERR_INVALID_ID))
        (var-set max-properties new-max)
        (ok true)
    )
)

(define-public (register-property (tour-hash (buff 32)) (prop-address (string-utf8 256)) (description (string-utf8 500)))
    (begin
        (try! (validate-hash tour-hash))
        (try! (validate-address prop-address))
        (try! (validate-description description))
        (asserts! (is-none (map-get? properties-by-hash { tour-hash: tour-hash })) (err ERR_DUPLICATE))
        (asserts! (< (var-get property-counter) (var-get max-properties)) (err ERR_INVALID_ID))
        (try! (stx-transfer? (var-get registration-fee) tx-sender (var-get admin)))
        (let
            (
                (new-id (var-get property-counter))
            )
            (map-insert properties
                { property-id: new-id }
                { owner: tx-sender, tour-hash: tour-hash, address: prop-address, description: description, timestamp: block-height, active: true }
            )
            (map-insert properties-by-hash { tour-hash: tour-hash } { property-id: new-id })
            (var-set property-counter (+ new-id u1))
            (ok new-id)
        )
    )
)

(define-public (update-property (property-id uint) (new-description (string-utf8 500)))
    (let
        (
            (property (unwrap! (map-get? properties { property-id: property-id }) (err ERR_INVALID_ID)))
        )
        (asserts! (is-eq tx-sender (get owner property)) (err ERR_NOT_OWNER))
        (asserts! (get active property) (err ERR_NOT_ACTIVE))
        (try! (validate-description new-description))
        (map-set properties
            { property-id: property-id }
            (merge property { description: new-description, timestamp: block-height })
        )
        (ok true)
    )
)

(define-public (deactivate-property (property-id uint))
    (let
        (
            (property (unwrap! (map-get? properties { property-id: property-id }) (err ERR_INVALID_ID)))
        )
        (asserts! (is-eq tx-sender (get owner property)) (err ERR_NOT_OWNER))
        (asserts! (get active property) (err ERR_ALREADY_INACTIVE))
        (map-set properties
            { property-id: property-id }
            (merge property { active: false })
        )
        (ok true)
    )
)