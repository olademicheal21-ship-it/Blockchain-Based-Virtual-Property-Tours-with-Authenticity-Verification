# 🏡 Blockchain-Based Virtual Property Tours with Authenticity Verification

This Web3 project leverages the Stacks blockchain and Clarity smart contracts to create a decentralized platform for virtual property tours, ensuring the authenticity of real estate listings. By integrating blockchain technology, the platform addresses the real-world problem of fraudulent or misleading property listings in the real estate market, providing buyers and renters with verified, tamper-proof virtual tours and property details.

## ✨ Features

- **🔒 Secure Property Registration**: Property owners can register their listings with a unique hash of the virtual tour (e.g., 3D model, video, or images) and metadata.
- **✅ Authenticity Verification**: Buyers/renters can verify the legitimacy of a property listing and its virtual tour.
- **📜 Immutable Property Records**: Store property details (e.g., address, description, tour hash) on the blockchain for transparency.
- **🕰 Timestamped Listings**: Record the creation and update timestamps to establish a verifiable timeline.
- **🔄 Ownership Transfer**: Facilitate secure transfer of property listing ownership (e.g., during sales).
- **🛡️ Fraud Prevention**: Prevent duplicate or unauthorized registrations of the same property.
- **🔍 Public Query Interface**: Allow anyone to query property details and verify authenticity without compromising sensitive data.
- **💸 Escrow for Transactions**: Secure payments for property tours or bookings using an escrow system.

## 🛠 How It Works

**For Property Owners**:
1. Create a virtual tour (e.g., 3D model or video) and generate a SHA-256 hash of the tour file.
2. Register the property on the blockchain using the `register-property` function, providing:
   - Property hash (tour file hash)
   - Property address and description
   - Owner’s public key
3. The blockchain records the listing with a timestamp, ensuring immutable proof of ownership and authenticity.

**For Buyers/Renters**:
1. Query property details using `get-property-details` to view the registered hash, address, and description.
2. Verify the authenticity of the virtual tour by comparing the provided hash with the blockchain record using `verify-property`.
3. Use the escrow contract to securely pay for access to premium tour content or to initiate a booking.

**For Verifiers**:
- Use `verify-ownership` to confirm the registered owner of a property.
- Check the timestamp to ensure the listing’s creation date aligns with claims.
