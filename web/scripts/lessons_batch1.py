# Claude-written lessons, batch 1. Run: python web/scripts/lessons_batch1.py  -> writes web/public/lessons/<slug>.json
# The slug must match lessonSlug() in web/src/app/study/lib.ts (topic title, lowercased, non-alphanumerics -> "-").
import json, re, os, datetime

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "lessons")
NOW = datetime.datetime(2026, 12, 10, tzinfo=datetime.timezone.utc).isoformat()

def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:80]
def B(label, value, hot=False): return {"label": label, "value": str(value), "hot": hot}
def S(title, text, math, boxes): return {"title": title, "text": text, "math": math, "boxes": boxes}
def Q(q, options, answer, why): return {"q": q, "options": options, "answer": answer, "why": why}

L = []

L.append(dict(topic="RSA, hashes, MAC, digital signatures", title="RSA, hashes, MAC and digital signatures",
simple="""RSA is a lock with two different keys: a public key anyone can use to lock, and a private key only you can use to unlock.
It works because multiplying two big primes is easy, but splitting the product back into the primes is practically impossible.
A hash squeezes any message into a short fixed-size fingerprint; change one bit and the fingerprint changes completely.
A MAC is a hash mixed with a shared secret key, so the receiver knows the message was not changed AND came from someone with the key.
A digital signature is RSA run backwards on a hash: you 'lock' the hash with your private key, and anyone can check it with your public key.
Signatures give integrity, authentication and non-repudiation (you can't deny you signed). MACs can't give non-repudiation, because both sides share the key.""",
analogy="RSA is a post box: anyone can drop a letter in through the slot (public key), only the owner has the key to open it (private key). A signature is the opposite: a wax seal only you can press, that everyone can recognise.",
animation=[
 S("Pick two primes", "Choose two secret primes. Real RSA uses 1024-bit primes; we use tiny ones to see every number.", "p = 3, q = 11", [B("p",3,True),B("q",11,True),B("n","?"),B("φ(n)","?"),B("e","?"),B("d","?")]),
 S("Compute n and φ(n)", "n is public and part of both keys. φ(n) counts numbers coprime to n and stays secret.", "n = p·q = 33,  φ(n) = (p−1)(q−1) = 20", [B("p",3),B("q",11),B("n",33,True),B("φ(n)",20,True),B("e","?"),B("d","?")]),
 S("Choose public exponent e", "e must share no factor with φ(n). Real systems use 65537.", "gcd(e, 20) = 1  →  e = 3", [B("n",33),B("φ(n)",20),B("e",3,True),B("d","?"),B("public key","(3, 33)",True)]),
 S("Find private exponent d", "d is the inverse of e modulo φ(n): e·d leaves remainder 1 when divided by φ(n).", "3·d ≡ 1 (mod 20)  →  d = 7  (3·7 = 21 = 20+1)", [B("n",33),B("e",3),B("d",7,True),B("public key","(3, 33)"),B("private key","(7, 33)",True)]),
 S("Encrypt", "Sender uses the PUBLIC key. Message must be a number smaller than n.", "c = mᵉ mod n = 4³ mod 33 = 64 mod 33 = 31", [B("m",4),B("e",3),B("n",33),B("c",31,True)]),
 S("Decrypt", "Only the owner of d can undo it.", "m = cᵈ mod n = 31⁷ mod 33 = 4", [B("c",31),B("d",7),B("n",33),B("m",4,True)]),
 S("Sign a hash", "To sign, hash the message first, then apply the PRIVATE key. Anyone verifies with the public key.", "s = H(m)ᵈ mod n;  verify: sᵉ mod n == H(m)?  e.g. H=4: s = 4⁷ mod 33 = 16, 16³ mod 33 = 4 ✓", [B("H(m)",4),B("s = sign",16,True),B("verify sᵉ",4,True),B("valid?","yes",True)]),
],
video={"query":"RSA algorithm explained with example step by step", "why":"A worked small-number example makes the key generation steps stick before the exam."},
visual={"name":"CrypTool-Online","url":"https://www.cryptool.org/en/cto/","embeddable":False,"why":"Try RSA, hashes and classical ciphers in the browser with your own numbers."},
read=[{"book":"Atul Kahate, Cryptography and Network Security","section":"Asymmetric key cryptography: RSA; message digests, MAC, digital signatures","free":"Boneh & Shoup, A Graduate Course in Applied Cryptography (toc.cryptobook.us), RSA and signatures chapters"}],
practice={"task":"Run toy RSA: generate keys for p=5, q=11, encrypt m=9, decrypt it back, then sign and verify m=9.","language":"Python",
"code":"""from math import gcd
p, q = 5, 11
n, phi = p * q, (p - 1) * (q - 1)
e = 3
assert gcd(e, phi) == 1
d = pow(e, -1, phi)          # modular inverse (Python 3.8+)
m = 9
c = pow(m, e, n)
print("n =", n, "phi =", phi, "d =", d)
print("cipher =", c, "decrypted =", pow(c, d, n))
s = pow(m, d, n)             # sign with private key
print("signature =", s, "verifies:", pow(s, e, n) == m)
""","links":[{"name":"Python Tutor (step through the code)","url":"https://pythontutor.com/"}]},
quiz=[
 Q("p = 5, q = 7. What is φ(n)?", ["35","24","12","30"], 1, "φ(n) = (5−1)(7−1) = 24."),
 Q("Which key does the SENDER use to encrypt a confidential message to Bob?", ["Sender's private key","Bob's public key","Bob's private key","Shared secret key"], 1, "Anyone can lock with Bob's public key; only Bob's private key unlocks."),
 Q("Which key creates a digital signature?", ["Signer's private key","Receiver's public key","Signer's public key","Session key"], 0, "Only the signer has the private key, which is why a signature proves who signed."),
 Q("Which property does a MAC NOT provide?", ["Integrity","Authentication","Non-repudiation","Detecting tampering"], 2, "Both parties share the MAC key, so either could have made the tag."),
 Q("Why do we sign H(m) instead of m?", ["Hashes are secret","It is faster and works for long messages","RSA cannot sign","To hide m"], 1, "RSA works on numbers smaller than n; the hash is short and fixed-size, so signing is fast for any message length."),
],
cards=[{"front":"RSA key generation steps","back":"Pick primes p,q; n=pq; φ=(p−1)(q−1); choose e with gcd(e,φ)=1; d = e⁻¹ mod φ. Public (e,n), private (d,n)."},
 {"front":"RSA encrypt / decrypt","back":"c = mᵉ mod n;  m = cᵈ mod n"},
 {"front":"Hash vs MAC vs signature","back":"Hash: integrity only. MAC: integrity + authentication (shared key). Signature: integrity + authentication + non-repudiation (private key)."},
 {"front":"Why is RSA secure?","back":"Recovering d needs φ(n), which needs factoring n = pq; factoring large n is infeasible."},
 {"front":"Properties of a good hash","back":"Pre-image resistance, second pre-image resistance, collision resistance; avalanche effect."}],
sources=[{"type":"visualiser","name":"CrypTool-Online","url":"https://www.cryptool.org/en/cto/","why":"Hands-on RSA and hashing","score":26},
 {"type":"reference","name":"Wikipedia: RSA (cryptosystem)","url":"https://en.wikipedia.org/wiki/RSA_(cryptosystem)","why":"Accurate worked example and security notes","score":24},
 {"type":"book","name":"A Graduate Course in Applied Cryptography","url":"https://toc.cryptobook.us/","why":"Free, rigorous; go deeper after the exam","score":21}],
askPrompt="Give me a 10-mark answer on RSA with key generation, encryption and decryption for p=7, q=13, and explain how a digital signature differs from a MAC."))

L.append(dict(topic="Key management, Diffie-Hellman, PKI", title="Key management, Diffie-Hellman and PKI",
simple="""Two people who have never met need a shared secret key, but anyone can listen to their messages.
Diffie-Hellman (DH) lets them build the same secret by each mixing a private number into public values, without ever sending the secret.
The trick: raising to a power mod a prime is easy, but undoing it (the discrete logarithm) is hard.
Plain DH has no identity check, so an attacker in the middle can run DH with both sides (man-in-the-middle).
PKI fixes this: a trusted Certificate Authority (CA) signs a certificate that binds a name to a public key.
Your browser trusts a few root CAs, and checks the chain of signatures down to the website's certificate.""",
analogy="Paint mixing: both start with the same public yellow. Each adds a secret colour and swaps the mix. Each adds their secret again to what they got. Both end with the same brown, and nobody watching can un-mix the paint.",
animation=[
 S("Agree on public numbers", "A prime p and a generator g are public. Everyone, including the attacker, sees them.", "p = 23, g = 5", [B("p",23,True),B("g",5,True),B("Alice secret a","?"),B("Bob secret b","?")]),
 S("Pick secrets", "Each side picks a private number and never sends it.", "a = 6 (Alice),  b = 15 (Bob)", [B("p",23),B("g",5),B("a",6,True),B("b",15,True)]),
 S("Send public values", "Each sends g raised to their secret, mod p.", "A = 5⁶ mod 23 = 8,   B = 5¹⁵ mod 23 = 19", [B("a",6),B("b",15),B("A (sent)",8,True),B("B (sent)",19,True)]),
 S("Build the shared key", "Each raises what they received to their own secret. Both get gᵃᵇ mod p.", "Alice: 19⁶ mod 23 = 2;   Bob: 8¹⁵ mod 23 = 2", [B("A",8),B("B",19),B("Alice's key",2,True),B("Bob's key",2,True)]),
 S("Man-in-the-middle", "Mallory swaps A and B for her own values and ends up sharing one key with Alice and another with Bob, relaying everything.", "Alice ↔ Mallory (k1),  Mallory ↔ Bob (k2)", [B("Alice key","k1",True),B("Mallory","k1 & k2",True),B("Bob key","k2",True),B("authenticated?","no",True)]),
 S("PKI fixes identity", "Bob's public key comes inside a certificate signed by a CA. Alice checks the CA's signature using the CA public key she already trusts.", "verify(CA_pub, cert) → Bob's name + Bob's public key", [B("Root CA","trusted in browser"),B("Intermediate CA","signed by root"),B("bob.com cert","signed by intermediate",True),B("chain valid?","yes",True)]),
],
video={"query":"Diffie Hellman key exchange explained paint mixing","why":"The colour-mixing explanation is the fastest way to get the idea."},
visual={"name":"CrypTool-Online","url":"https://www.cryptool.org/en/cto/","embeddable":False,"why":"Try Diffie-Hellman with your own numbers."},
read=[{"book":"Atul Kahate, Cryptography and Network Security","section":"Key management: Diffie-Hellman, digital certificates, PKI, X.509","free":"Wikipedia: Diffie–Hellman key exchange; Public key infrastructure"}],
practice={"task":"Simulate DH with p=23, g=5 and random secrets; then simulate a man-in-the-middle and show Alice and Bob end with different keys.","language":"Python",
"code":"""import random
p, g = 23, 5
a, b, m = random.randint(2, 21), random.randint(2, 21), random.randint(2, 21)
A, B = pow(g, a, p), pow(g, b, p)
print("honest:", pow(B, a, p), pow(A, b, p))      # equal
M = pow(g, m, p)                                  # Mallory replaces A and B with M
print("alice key", pow(M, a, p), "bob key", pow(M, b, p))
print("mallory has", pow(A, m, p), pow(B, m, p))  # matches both
""","links":[{"name":"Python Tutor","url":"https://pythontutor.com/"}]},
quiz=[
 Q("p = 23, g = 5, a = 6. What does Alice send?", ["6","8","2","19"], 1, "5⁶ mod 23 = 8."),
 Q("DH security rests on which hard problem?", ["Integer factoring","Discrete logarithm","Hash collisions","Prime testing"], 1, "Recovering a from gᵃ mod p is the discrete log problem."),
 Q("What does plain DH NOT protect against?", ["Eavesdropping","Man-in-the-middle","Replay of ciphertext only","Brute force on large p"], 1, "DH has no authentication, so an active attacker can sit in the middle."),
 Q("What does a CA sign in an X.509 certificate?", ["The user's private key","The binding of identity to public key","The session key","The website's HTML"], 1, "The certificate binds a subject name to a public key, signed by the CA."),
 Q("Revoked certificates are checked with:", ["DNS","CRL or OCSP","ARP","DHCP"], 1, "Certificate Revocation Lists and OCSP report revoked certificates."),
],
cards=[{"front":"DH steps","back":"Public p,g. A=gᵃ mod p, B=gᵇ mod p. Key = Bᵃ = Aᵇ = gᵃᵇ mod p."},
 {"front":"Weakness of plain DH","back":"No authentication → man-in-the-middle."},
 {"front":"What is PKI?","back":"CAs, certificates (X.509), registration authorities, revocation (CRL/OCSP) and trust chains that bind identities to public keys."},
 {"front":"X.509 certificate key fields","back":"Version, serial, signature algorithm, issuer, validity, subject, subject public key, extensions, CA signature."}],
sources=[{"type":"reference","name":"Wikipedia: Diffie–Hellman key exchange","url":"https://en.wikipedia.org/wiki/Diffie%E2%80%93Hellman_key_exchange","why":"Clear worked example and MITM note","score":24},
 {"type":"reference","name":"Wikipedia: Public key infrastructure","url":"https://en.wikipedia.org/wiki/Public_key_infrastructure","why":"PKI components in one page","score":21},
 {"type":"visualiser","name":"CrypTool-Online","url":"https://www.cryptool.org/en/cto/","why":"Interactive","score":24}],
askPrompt="Explain Diffie-Hellman with p=29, g=2, a=5, b=7 step by step, then draw (in text) how a man-in-the-middle attack works and how certificates stop it."))

L.append(dict(topic="Clustering, k-means, EM", title="Clustering: k-means and EM",
simple="""Clustering groups unlabelled data so that points in the same group are close and groups are far apart.
k-means: pick k centres, give each point to its nearest centre, move each centre to the mean of its points, repeat until nothing moves.
It always stops, but the answer depends on the starting centres, so run it several times (or use k-means++ starts).
EM (Expectation-Maximisation) is the 'soft' version: each point belongs to every cluster with a probability.
E-step: compute those probabilities. M-step: update each cluster's mean, spread and weight using them. Repeat.
k-means is EM with hard 0/1 memberships and equal round clusters.""",
analogy="Opening k tea stalls in a hostel campus: each student walks to the nearest stall, then each stall moves to the middle of its customers. Repeat until no stall moves.",
animation=[
 S("Data and k", "Six points on a line, k = 2. Start centres at the first two points (bad on purpose).", "x = [1, 2, 3, 10, 11, 12],  c₁ = 1,  c₂ = 2", [B("c₁",1,True),B("c₂",2,True),B("cluster 1","?"),B("cluster 2","?")]),
 S("Assign (step 1)", "Each point joins its nearest centre.", "1→c₁;  2,3,10,11,12→c₂", [B("c₁",1),B("c₂",2),B("cluster 1","{1}",True),B("cluster 2","{2,3,10,11,12}",True)]),
 S("Update (step 1)", "Move each centre to the mean of its cluster.", "c₁ = 1,  c₂ = (2+3+10+11+12)/5 = 7.6", [B("c₁",1),B("c₂",7.6,True),B("cluster 1","{1}"),B("cluster 2","{2,3,10,11,12}")]),
 S("Assign (step 2)", "2 and 3 are now closer to c₁.", "|2−1|=1 < |2−7.6|=5.6", [B("c₁",1),B("c₂",7.6),B("cluster 1","{1,2,3}",True),B("cluster 2","{10,11,12}",True)]),
 S("Update (step 2)", "Recompute means.", "c₁ = 2,  c₂ = 11", [B("c₁",2,True),B("c₂",11,True),B("cluster 1","{1,2,3}"),B("cluster 2","{10,11,12}")]),
 S("Converged", "Assignments no longer change, so stop. Objective (sum of squared distances) = 4.", "SSE = (1+0+1) + (1+0+1) = 4", [B("c₁",2),B("c₂",11),B("SSE",4,True),B("changed?","no",True)]),
 S("EM: soft version", "EM gives point 3 a probability for each cluster instead of a hard label, then weights the means by those probabilities.", "E: γ(3,1)=P(cluster 1 | x=3)  ≈ 0.99;  M: μ₁ = Σγᵢxᵢ / Σγᵢ", [B("γ(3, c₁)","≈0.99",True),B("γ(3, c₂)","≈0.01",True),B("μ₁","weighted mean"),B("σ, π","also updated")]),
],
video={"query":"k-means clustering algorithm explained step by step","why":"Seeing centres move each iteration makes the algorithm obvious."},
visual={"name":"Visualizing K-Means (Naftali Harris)","url":"https://www.naftaliharris.com/blog/visualizing-k-means-clustering/","embeddable":False,"why":"Click to place centres and step through iterations yourself."},
read=[{"book":"Alpaydin, Introduction to Machine Learning (3e)","section":"Ch. 7 Clustering: k-means, Expectation-Maximization","free":"James et al., An Introduction to Statistical Learning (statlearning.com), Ch. 12 Unsupervised learning"}],
practice={"task":"Write k-means from scratch for 1-D data and check it against the worked example; then try 3 different starts.","language":"Python",
"code":"""def kmeans(xs, cs, iters=10):
    for _ in range(iters):
        groups = [[] for _ in cs]
        for x in xs:
            groups[min(range(len(cs)), key=lambda i: abs(x - cs[i]))].append(x)
        new = [sum(g) / len(g) if g else c for g, c in zip(groups, cs)]
        if new == cs:
            break
        cs = new
    return cs, groups

print(kmeans([1, 2, 3, 10, 11, 12], [1, 2]))   # ([2.0, 11.0], [[1, 2, 3], [10, 11, 12]])
""","links":[{"name":"scikit-learn KMeans docs","url":"https://scikit-learn.org/stable/modules/clustering.html#k-means"}]},
quiz=[
 Q("k-means minimises:", ["Number of clusters","Sum of squared distances to assigned centres","Maximum distance","Entropy"], 1, "The objective is within-cluster sum of squares."),
 Q("Why run k-means several times?", ["It is random and may hit a local minimum","It never converges","To change k","To label data"], 0, "Different starts can converge to different local minima."),
 Q("In EM, the E-step computes:", ["New means","Responsibilities (membership probabilities)","The number of clusters","The loss gradient"], 1, "E-step = expected memberships given current parameters."),
 Q("Centres 1 and 7.6: which cluster does x = 3 join?", ["1","2","both","neither"], 0, "|3−1| = 2 < |3−7.6| = 4.6."),
 Q("A common way to choose k:", ["Elbow method on SSE","Always 2","Number of features","Learning rate"], 0, "Plot SSE vs k and pick the bend (or use silhouette)."),
],
cards=[{"front":"k-means loop","back":"Assign each point to nearest centre → move centres to means → repeat until no change."},
 {"front":"k-means vs EM (GMM)","back":"Hard vs soft membership; k-means = EM with equal spherical clusters and 0/1 responsibilities."},
 {"front":"EM steps","back":"E: compute responsibilities γ. M: update μ, Σ, π using γ. Likelihood never decreases."},
 {"front":"Choosing k","back":"Elbow on SSE, silhouette score, or domain knowledge."}],
sources=[{"type":"visualiser","name":"Visualizing K-Means","url":"https://www.naftaliharris.com/blog/visualizing-k-means-clustering/","why":"Best interactive demo","score":27},
 {"type":"book","name":"An Introduction to Statistical Learning","url":"https://www.statlearning.com/","why":"Free, beginner friendly","score":24},
 {"type":"docs","name":"scikit-learn clustering","url":"https://scikit-learn.org/stable/modules/clustering.html","why":"What you use in practice","score":22}],
askPrompt="Run one full EM iteration by hand for a 2-component 1-D Gaussian mixture on x = [1, 2, 3, 10, 11, 12] with μ₁=1, μ₂=12, σ=1, equal weights."))

L.append(dict(topic="Decision trees, assessing classifiers", title="Decision trees and assessing classifiers",
simple="""A decision tree asks yes/no questions about features, one at a time, until it reaches a leaf with a class label.
At each node it picks the question that makes the children most 'pure' (mostly one class).
Impurity is measured with entropy (or Gini). Information gain = parent entropy − weighted child entropy. Pick the split with the highest gain.
Deep trees memorise noise (overfitting), so we limit depth or prune.
To judge any classifier, use a confusion matrix: TP, FP, FN, TN.
Accuracy can lie on imbalanced data; use precision, recall, F1 and ROC/AUC, and always test on data the model never saw (cross-validation).""",
analogy="The game '20 questions': a good first question ('Is it alive?') splits the possibilities in half; a bad one ('Is it a blue whale?') tells you almost nothing.",
animation=[
 S("Start impure", "8 samples: 4 Yes, 4 No. Maximum uncertainty.", "H = −(½log₂½ + ½log₂½) = 1.0", [B("Yes",4),B("No",4),B("Entropy",1.0,True)]),
 S("Try split A", "Split A gives two mixed children: (3 Yes, 1 No) and (1 Yes, 3 No).", "H(child) = −(¾log₂¾ + ¼log₂¼) ≈ 0.811", [B("left","3Y 1N"),B("right","1Y 3N"),B("H left",0.811,True),B("H right",0.811,True)]),
 S("Gain of split A", "Weighted child entropy is 0.811, so gain is small.", "Gain = 1.0 − (4/8·0.811 + 4/8·0.811) = 0.189", [B("Gain A",0.189,True),B("Gain B","?")]),
 S("Try split B", "Split B separates the classes perfectly: (4 Yes, 0 No) and (0 Yes, 4 No).", "Gain = 1.0 − 0 = 1.0  →  choose B", [B("Gain A",0.189),B("Gain B",1.0,True),B("chosen","B",True)]),
 S("Confusion matrix", "Test the tree on 100 unseen samples.", "TP=40  FP=10  FN=20  TN=30", [B("TP",40,True),B("FP",10,True),B("FN",20,True),B("TN",30,True)]),
 S("Metrics", "Each metric answers a different question.", "Acc = 70/100 = 0.70;  Precision = 40/50 = 0.80;  Recall = 40/60 ≈ 0.67;  F1 ≈ 0.73", [B("Accuracy",0.70),B("Precision",0.80,True),B("Recall",0.67,True),B("F1",0.73,True)]),
],
video={"query":"decision tree entropy information gain example","why":"Watch one full gain calculation before trying exam problems."},
visual={"name":"MLU-Explain: Decision Trees","url":"https://mlu-explain.github.io/decision-tree/","embeddable":False,"why":"Scroll-driven animated explanation from Amazon's ML University."},
read=[{"book":"Alpaydin, Introduction to Machine Learning (3e)","section":"Ch. 9 Decision Trees; Ch. 19 Design and Analysis of ML Experiments","free":"An Introduction to Statistical Learning (statlearning.com), Ch. 8 Tree-based methods"}],
practice={"task":"Write entropy and information gain functions; check the two splits from the animation; then compute precision/recall/F1 from a confusion matrix.","language":"Python",
"code":"""from math import log2

def H(*counts):
    n = sum(counts)
    return -sum(c / n * log2(c / n) for c in counts if c)

def gain(parent, children):
    n = sum(parent)
    return H(*parent) - sum(sum(c) / n * H(*c) for c in children)

print(round(gain((4, 4), [(3, 1), (1, 3)]), 3))   # 0.189
print(gain((4, 4), [(4, 0), (0, 4)]))             # 1.0
TP, FP, FN, TN = 40, 10, 20, 30
p, r = TP / (TP + FP), TP / (TP + FN)
print(p, round(r, 2), round(2 * p * r / (p + r), 2))
""","links":[{"name":"scikit-learn decision trees","url":"https://scikit-learn.org/stable/modules/tree.html"}]},
quiz=[
 Q("Entropy of a node with 4 Yes and 4 No:", ["0","0.5","1","2"], 2, "Even split of two classes has entropy 1 bit."),
 Q("Which split does ID3 choose?", ["Lowest gain","Highest information gain","Most children","Random"], 1, "ID3 picks the attribute with the highest gain."),
 Q("TP=40, FP=10. Precision?", ["0.67","0.80","0.70","0.40"], 1, "40 / (40+10) = 0.8."),
 Q("Disease test where missing a sick patient is worst: maximise", ["Precision","Recall","Accuracy","Specificity"], 1, "Recall counts how many actual positives you caught."),
 Q("Fix for an overfitting tree:", ["Grow deeper","Pruning / max depth","Remove test set","Use more features"], 1, "Limiting depth or pruning removes noise-fitting branches."),
],
cards=[{"front":"Information gain","back":"Gain = H(parent) − Σ (nᵢ/n)·H(childᵢ)"},
 {"front":"Entropy","back":"H = −Σ pᵢ log₂ pᵢ; 0 = pure, 1 = 50/50 (two classes)"},
 {"front":"Precision / Recall","back":"Precision = TP/(TP+FP). Recall = TP/(TP+FN)."},
 {"front":"F1","back":"2PR/(P+R), harmonic mean of precision and recall"},
 {"front":"k-fold cross-validation","back":"Split data into k parts; train on k−1, test on 1; repeat k times; average."}],
sources=[{"type":"visualiser","name":"MLU-Explain: Decision Trees","url":"https://mlu-explain.github.io/decision-tree/","why":"Animated, beginner friendly","score":28},
 {"type":"book","name":"An Introduction to Statistical Learning","url":"https://www.statlearning.com/","why":"Free textbook chapter on trees","score":24},
 {"type":"visualiser","name":"MLU-Explain: Precision & Recall","url":"https://mlu-explain.github.io/precision-recall/","why":"Interactive metric intuition","score":25}],
askPrompt="Build the full ID3 tree by hand for the classic 14-row PlayTennis dataset, showing the gain for every attribute at the root."))

L.append(dict(topic="Design principles, design patterns, architecture patterns (MVC etc.)", title="Design principles, design patterns and MVC",
simple="""Design principles are rules of thumb that keep code easy to change. The big five are SOLID.
S: one class, one reason to change. O: extend behaviour without editing old code. L: a subclass must work wherever its parent works.
I: small focused interfaces. D: depend on interfaces, not concrete classes.
Design patterns are named, reusable solutions to common design problems (Gang of Four: creational, structural, behavioural).
Observer is the one to know first: when a subject changes, it notifies all its listeners automatically.
MVC splits an app into Model (data + rules), View (what you see) and Controller (handles input). The view observes the model.""",
analogy="A restaurant: the kitchen is the Model (food and rules), the plate on your table is the View, the waiter is the Controller who takes your order to the kitchen. The kitchen doesn't care what the plate looks like.",
animation=[
 S("The problem", "One class reads input, stores the count and prints it. Any change (new UI, new rule) touches the same class.", "class CounterApp { read(); count++; print(); }", [B("Input","mixed",True),B("Data","mixed",True),B("Display","mixed",True)]),
 S("Split into MVC", "Each concern gets its own class: single responsibility.", "Model: Counter   View: CounterView   Controller: CounterController", [B("Model","Counter",True),B("View","CounterView",True),B("Controller","CounterController",True)]),
 S("User clicks +", "The controller receives the event and calls the model. It does not touch the view.", "controller.onPlus() → model.increment()", [B("Controller","onPlus()",True),B("Model.count",0),B("View shows",0)]),
 S("Model changes", "The model updates its state and notifies observers (Observer pattern).", "count = 1;  notifyAll()", [B("Model.count",1,True),B("observers","[CounterView]"),B("View shows",0)]),
 S("View refreshes", "The view was registered as an observer, so it re-reads the model and redraws.", "view.update(model) → shows 1", [B("Model.count",1),B("View shows",1,True)]),
 S("Add a second view", "Open/closed: add a LogView observer without editing Counter.", "model.addObserver(new LogView())", [B("observers","[CounterView, LogView]",True),B("Counter edited?","no",True)]),
],
video={"query":"MVC architecture explained with observer pattern","why":"Ties the architecture pattern to the design pattern underneath it."},
visual={"name":"Refactoring.Guru: Observer","url":"https://refactoring.guru/design-patterns/observer","embeddable":False,"why":"Illustrated pattern catalogue with UML and code in Java."},
read=[{"book":"Lethbridge & Laganiere, Object-Oriented Software Engineering","section":"Ch. 6 Using design patterns; Ch. 9 Architecting and designing software (MVC)","free":"refactoring.guru/design-patterns (free online catalogue)"}],
practice={"task":"Implement the Observer pattern in Java: a Counter model with two observers (console view and a log view). Then draw the class diagram.","language":"Java",
"code":"""import java.util.*;

interface Observer { void update(int value); }

class Counter {                       // Model
    private int count = 0;
    private final List<Observer> observers = new ArrayList<>();
    void addObserver(Observer o) { observers.add(o); }
    void increment() { count++; observers.forEach(o -> o.update(count)); }
}

public class Main {
    public static void main(String[] args) {
        Counter model = new Counter();
        model.addObserver(v -> System.out.println("View shows " + v));
        model.addObserver(v -> System.out.println("Log: count changed to " + v));
        model.increment();            // Controller action
        model.increment();
    }
}
""","links":[{"name":"Run Java online (Programiz)","url":"https://www.programiz.com/java-programming/online-compiler/"}]},
quiz=[
 Q("Which SOLID rule says 'extend without modifying'?", ["Single responsibility","Open/closed","Liskov","Dependency inversion"], 1, "Open for extension, closed for modification."),
 Q("Observer belongs to which GoF category?", ["Creational","Structural","Behavioural","Architectural"], 2, "It defines how objects communicate."),
 Q("In MVC, who handles a button click?", ["Model","View","Controller","Database"], 2, "The controller interprets input and calls the model."),
 Q("Singleton is a … pattern.", ["Creational","Structural","Behavioural","Concurrency"], 0, "It controls object creation."),
 Q("High cohesion and low coupling means:", ["Classes do one thing and depend little on each other","Many global variables","One big class","Deep inheritance"], 0, "Focused classes with few dependencies are easy to change."),
],
cards=[{"front":"SOLID","back":"Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion"},
 {"front":"GoF categories","back":"Creational (Singleton, Factory, Builder), Structural (Adapter, Facade, Composite), Behavioural (Observer, Strategy, Command)"},
 {"front":"MVC roles","back":"Model: data + rules. View: display. Controller: input → model calls. View observes model."},
 {"front":"Observer pattern","back":"Subject keeps a list of observers and calls update() on each when its state changes."}],
sources=[{"type":"reference","name":"Refactoring.Guru design patterns","url":"https://refactoring.guru/design-patterns","why":"Clear diagrams and Java code","score":28},
 {"type":"reference","name":"Wikipedia: Model–view–controller","url":"https://en.wikipedia.org/wiki/Model%E2%80%93view%E2%80%93controller","why":"History and variants","score":19}],
askPrompt="Give a 10-mark answer on MVC with a class diagram in text, and show which SOLID principles it follows. Then compare Strategy and State patterns."))

L.append(dict(topic="Virtualization: CPU, memory, I/O", title="Virtualization: CPU, memory and I/O",
simple="""Virtualization lets one physical machine run many virtual machines (VMs), each believing it owns the hardware.
A hypervisor (VMM) sits between VMs and hardware. Type 1 runs on bare metal (Xen, ESXi, KVM); Type 2 runs on a host OS (VirtualBox).
CPU: guest code runs directly on the CPU; privileged instructions trap to the hypervisor, which emulates them (trap-and-emulate). Intel VT-x / AMD-V add hardware support.
Memory: guest 'physical' memory is itself virtual. Old way: shadow page tables. New way: hardware nested paging (EPT/NPT).
I/O: full emulation (slow), para-virtual drivers like virtio (fast, guest knows it's virtual), or direct device passthrough (fastest).
Full virtualization needs no guest changes; para-virtualization modifies the guest to call the hypervisor (hypercalls).""",
analogy="A hostel warden (hypervisor) gives each student (VM) a 'private room'. Students do normal things alone, but anything risky like rewiring the electricity must go through the warden.",
animation=[
 S("Without virtualization", "One OS owns the hardware directly.", "App → OS → Hardware", [B("Hardware","1 machine"),B("OS","1"),B("Apps","many")]),
 S("Add a hypervisor", "Type 1 hypervisor on bare metal hosts several guest OSes.", "VM1 | VM2 | VM3  →  Hypervisor  →  Hardware", [B("Hypervisor","Type 1 (KVM/Xen)",True),B("VMs",3,True),B("Hardware","shared")]),
 S("CPU: normal instruction", "User-level and most kernel instructions run directly on the CPU at full speed.", "add, mov, cmp → run natively", [B("guest instr","mov",True),B("traps?","no"),B("speed","native")]),
 S("CPU: privileged instruction", "A privileged instruction traps to the hypervisor, which emulates it for that VM only.", "guest: cli / write CR3 → trap → VMM emulates → resume", [B("guest instr","write CR3",True),B("traps?","yes",True),B("handled by","hypervisor",True)]),
 S("Memory: two-level translation", "Guest virtual → guest physical (guest page table) → host physical (hypervisor's table, EPT in hardware).", "GVA → GPA → HPA", [B("GVA","0x4000"),B("GPA","0x9000",True),B("HPA","0x7F000",True),B("done by","MMU + EPT")]),
 S("I/O choices", "Emulated devices are slow; virtio uses shared queues; passthrough gives the VM a real device.", "emulation < para-virtual (virtio) < passthrough (SR-IOV)", [B("emulated","slow, any guest"),B("virtio","fast, needs driver",True),B("passthrough","fastest, no sharing")]),
],
video={"query":"virtualization hypervisor type 1 type 2 trap and emulate explained","why":"Covers the exam favourites: hypervisor types and trap-and-emulate."},
visual={"name":"OSTEP (Operating Systems: Three Easy Pieces)","url":"https://pages.cs.wisc.edu/~remzi/OSTEP/","embeddable":False,"why":"Free chapters on address translation and the VMM appendix."},
read=[{"book":"Hwang, Fox, Dongarra - Distributed and Cloud Computing","section":"Ch. 3 Virtual machines and virtualization of clusters and data centers","free":"OSTEP (pages.cs.wisc.edu/~remzi/OSTEP/): address translation, paging, and the Virtual Machine Monitors appendix"}],
practice={"task":"Check whether hardware virtualization (VT-x/AMD-V) is on in your laptop, then install VirtualBox or use WSL2 and note which kind of virtualization each uses.","language":"Shell",
"code":"""# Windows PowerShell: is hardware virtualization on?
systeminfo | findstr /i "Virtualization Hyper-V"
# Linux: count CPU flags for Intel VT-x (vmx) or AMD-V (svm)
grep -Ec '(vmx|svm)' /proc/cpuinfo
""","links":[{"name":"VirtualBox","url":"https://www.virtualbox.org/"},{"name":"KVM","url":"https://linux-kvm.org/"}]},
quiz=[
 Q("VMware ESXi and Xen are:", ["Type 2 hypervisors","Type 1 hypervisors","Containers","Emulators only"], 1, "They run directly on hardware."),
 Q("Trap-and-emulate handles:", ["All instructions","Privileged/sensitive instructions","Only I/O","Only memory reads"], 1, "Only privileged instructions trap; the rest run natively."),
 Q("Para-virtualization means:", ["Guest OS is modified to make hypercalls","No hypervisor","Hardware is duplicated","Only Type 2"], 0, "The guest knows it is virtual and cooperates."),
 Q("EPT/NPT speeds up:", ["Disk I/O","Memory address translation","Network","Boot time"], 1, "Hardware walks both page-table levels, replacing shadow page tables."),
 Q("Fastest I/O option for a VM:", ["Full emulation","virtio","Device passthrough (SR-IOV)","Binary translation"], 2, "The VM talks to real hardware directly."),
],
cards=[{"front":"Type 1 vs Type 2 hypervisor","back":"Type 1: bare metal (Xen, ESXi, KVM). Type 2: on a host OS (VirtualBox, VMware Workstation)."},
 {"front":"Full vs para vs hardware-assisted","back":"Full: unmodified guest (binary translation). Para: modified guest, hypercalls. HW-assisted: VT-x/AMD-V traps."},
 {"front":"Memory virtualization","back":"GVA→GPA→HPA; shadow page tables (software) or EPT/NPT (hardware)."},
 {"front":"I/O virtualization","back":"Emulation, para-virtual (virtio), direct passthrough (SR-IOV)."}],
sources=[{"type":"book","name":"OSTEP","url":"https://pages.cs.wisc.edu/~remzi/OSTEP/","why":"Free, very clear OS foundations","score":25},
 {"type":"reference","name":"Wikipedia: Hypervisor","url":"https://en.wikipedia.org/wiki/Hypervisor","why":"Types and examples","score":19}],
askPrompt="Write a 10-mark answer comparing full virtualization, para-virtualization and hardware-assisted virtualization, with a diagram in text for each."))

L.append(dict(topic="RTOS tasks, semaphores", title="RTOS tasks and semaphores",
simple="""An RTOS runs several tasks and always gives the CPU to the highest-priority task that is ready.
Each task is in one state: Running, Ready (waiting for CPU) or Blocked (waiting for an event, delay or semaphore).
When two tasks share data, a task can be interrupted half-way through an update, leaving the data broken (shared-data problem).
A semaphore is a token: take it before touching shared data, give it back after. If it's taken, you block until it's free.
Binary semaphores protect one resource; counting semaphores track N identical resources; they are also used to signal between tasks.
Danger: priority inversion (a low task holds the semaphore, a medium task starves it, a high task waits). Fix: priority inheritance (mutex).""",
analogy="One washroom key at the hostel reception. Whoever takes the key uses the washroom; others wait in line. Forget to return the key and everyone is stuck (deadlock).",
animation=[
 S("Two tasks, shared data", "TaskH (high priority) and TaskL (low) both update the shared temperature record.", "shared: temp = {hi: 30, lo: 20}", [B("TaskH","Blocked (waiting 10 ms)"),B("TaskL","Running",True),B("semaphore","free (1)"),B("temp","30/20")]),
 S("TaskL takes the semaphore", "Before writing, TaskL takes the token.", "takeSemaphore(sem) → 1 → 0", [B("TaskL","Running, holds sem",True),B("semaphore","taken (0)",True),B("temp","writing hi=35…",True)]),
 S("TaskH wakes up", "TaskH's delay ends. Higher priority, so the RTOS switches to it immediately.", "scheduler: TaskH ready → preempt TaskL", [B("TaskH","Running",True),B("TaskL","Ready (preempted)",True),B("semaphore","taken (0)")]),
 S("TaskH blocks on the semaphore", "TaskH tries to take it, but it is taken, so TaskH blocks. The half-written record stays safe.", "takeSemaphore(sem) → blocked", [B("TaskH","Blocked on sem",True),B("TaskL","Running",True),B("semaphore","taken (0)")]),
 S("TaskL gives it back", "TaskL finishes writing and releases the semaphore. TaskH unblocks and preempts at once.", "giveSemaphore(sem) → TaskH Ready → Running", [B("TaskL","Ready"),B("TaskH","Running, holds sem",True),B("temp","35/20 (consistent)",True)]),
 S("Priority inversion", "If a medium task runs while TaskL holds the semaphore, TaskH waits for the medium task too. A mutex with priority inheritance boosts TaskL to high priority to fix it.", "L holds sem; M preempts L; H waits on L → fix: L inherits H's priority", [B("TaskH","waiting",True),B("TaskM","Running (bad)",True),B("TaskL","stuck",True),B("fix","priority inheritance",True)]),
],
video={"query":"RTOS semaphore mutex priority inversion explained","why":"Short clips on semaphores and priority inversion cover the exam questions."},
visual={"name":"FreeRTOS documentation","url":"https://www.freertos.org/","embeddable":False,"why":"Real RTOS API for tasks, semaphores and mutexes; free book 'Mastering the FreeRTOS Real Time Kernel'."},
read=[{"book":"David E. Simon, An Embedded Software Primer","section":"Ch. 6 Introduction to real-time operating systems (tasks, states, semaphores, shared data)","free":"Mastering the FreeRTOS Real Time Kernel (free PDF on freertos.org)"}],
practice={"task":"Simulate the shared-data bug with Python threads, then fix it with a semaphore. Compare the totals with and without it.","language":"Python",
"code":"""import threading, time
total, sem = 0, threading.Semaphore(1)

def worker(use_sem):
    global total
    for _ in range(200):
        if use_sem: sem.acquire()
        t = total          # read
        time.sleep(0)      # force a task switch between read and write
        total = t + 1      # write
        if use_sem: sem.release()

for use_sem in (False, True):
    total = 0
    ts = [threading.Thread(target=worker, args=(use_sem,)) for _ in range(4)]
    [t.start() for t in ts]; [t.join() for t in ts]
    print("with semaphore" if use_sem else "no semaphore  ", total, "(expected 800)")
""","links":[{"name":"FreeRTOS","url":"https://www.freertos.org/"}]},
quiz=[
 Q("An RTOS scheduler runs:", ["The oldest task","The highest-priority Ready task","Tasks in turn always","The shortest task"], 1, "Priority-based preemptive scheduling."),
 Q("A task waiting for a semaphore is:", ["Running","Ready","Blocked","Deleted"], 2, "It cannot run until the event happens."),
 Q("Priority inversion is fixed by:", ["Removing priorities","Priority inheritance","Faster CPU","More semaphores"], 1, "The holder temporarily gets the waiter's priority."),
 Q("A counting semaphore initialised to 3 means:", ["3 tasks","3 identical resources available","3 ms timeout","3 priorities"], 1, "Up to 3 takes succeed before tasks block."),
 Q("Deadlock with two semaphores is avoided by:", ["Always taking them in the same order","Taking them randomly","Never giving them","Using interrupts"], 0, "A fixed global order breaks circular wait."),
],
cards=[{"front":"RTOS task states","back":"Running, Ready, Blocked (and Suspended in some RTOSes)."},
 {"front":"Shared-data problem","back":"A task or ISR is interrupted mid-update of shared data, leaving it inconsistent. Fix: semaphores or disabling interrupts briefly."},
 {"front":"Priority inversion","back":"High waits on Low holding a resource while Medium runs. Fix: priority inheritance or priority ceiling."},
 {"front":"Binary vs counting semaphore","back":"Binary: 0/1, one resource or signal. Counting: 0..N, N identical resources."}],
sources=[{"type":"docs","name":"FreeRTOS","url":"https://www.freertos.org/","why":"Industry RTOS, free book","score":24},
 {"type":"reference","name":"Wikipedia: Priority inversion","url":"https://en.wikipedia.org/wiki/Priority_inversion","why":"Mars Pathfinder case study","score":20}],
askPrompt="Explain with a timeline the Mars Pathfinder priority inversion bug and how priority inheritance fixed it; then list 5 semaphore pitfalls from Simon's book."))

L.append(dict(topic="Two pointers & sliding window", title="Two pointers and sliding window",
simple="""Many array/string problems look like they need two nested loops (O(n²)). Two pointers often make them O(n).
Opposite-ends pointers: on a SORTED array, start l at the left and r at the right. If the sum is too big, move r left; too small, move l right.
Each step throws away one element for good, so it finishes in at most n steps.
Sliding window: two pointers moving the same direction that mark a window [l, r]. Grow r to include more; shrink l when the window breaks a rule.
Use it for 'longest/shortest subarray or substring such that …'.
Pattern signal: contiguous subarray/substring + a condition you can update in O(1) when adding/removing one element.""",
analogy="Finding two friends whose heights add to exactly 300 cm in a line sorted by height: start with the shortest and tallest; if too tall together, send the tallest away; if too short, send the shortest away.",
animation=[
 S("Pair sum in sorted array", "Find two numbers adding to 15.", "a = [1, 2, 4, 7, 11, 15], target = 15", [B("l → a[0]",1,True),B("r → a[5]",15,True),B("sum",16),B("action","sum > 15 → r−−")]),
 S("Move r left", "16 was too big; anything with 15 and a bigger left value is bigger still, so drop 15.", "1 + 11 = 12", [B("l → a[0]",1),B("r → a[4]",11,True),B("sum",12,True),B("action","sum < 15 → l++")]),
 S("Move l right", "12 is too small; 1 can't pair with anything ≤ 11 to make 15.", "2 + 11 = 13", [B("l → a[1]",2,True),B("r → a[4]",11),B("sum",13,True),B("action","l++")]),
 S("Found", "4 + 11 = 15. Total steps ≤ n, so O(n) time, O(1) space.", "return (2, 4)", [B("l → a[2]",4,True),B("r → a[4]",11,True),B("sum",15,True),B("found","yes",True)]),
 S("Sliding window: longest substring without repeats", "Grow r; if s[r] is already in the window, shrink from l until it isn't.", "s = \"abcabcbb\"", [B("window","abc",True),B("l",0),B("r",2),B("best",3,True)]),
 S("Shrink on repeat", "r=3 brings 'a' again: move l past the old 'a'. Window stays valid and best stays 3.", "window \"bca\", l=1, r=3", [B("window","bca",True),B("l",1,True),B("r",3,True),B("best",3)]),
],
video={"query":"two pointers sliding window technique explained leetcode","why":"Pattern-level explanation you can reuse across dozens of problems."},
visual={"name":"Python Tutor","url":"https://pythontutor.com/","embeddable":False,"why":"Paste the practice code and watch l and r move step by step."},
read=[{"book":"Striver A2Z DSA sheet","section":"Two pointers / sliding window","free":"Competitive Programmer's Handbook (cses.fi/book/book.pdf), two pointers method"}],
practice={"task":"Solve the three linked LeetCode problems in this order. Try each for 20 minutes before using hints in the DSA tab.","language":"Python",
"code":"""def pair_sum(a, target):           # a is sorted
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target: return l, r
        if s < target: l += 1
        else: r -= 1
    return None

def longest_unique(s):
    seen, l, best = {}, 0, 0
    for r, ch in enumerate(s):
        if ch in seen and seen[ch] >= l:
            l = seen[ch] + 1
        seen[ch] = r
        best = max(best, r - l + 1)
    return best

print(pair_sum([1, 2, 4, 7, 11, 15], 15))   # (2, 4)
print(longest_unique("abcabcbb"))           # 3
""","links":[{"name":"Two Sum II (sorted)","url":"https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/"},{"name":"Longest Substring Without Repeating Characters","url":"https://leetcode.com/problems/longest-substring-without-repeating-characters/"},{"name":"Container With Most Water","url":"https://leetcode.com/problems/container-with-most-water/"}]},
quiz=[
 Q("Opposite-end two pointers for pair sum need the array to be:", ["Unique","Sorted","Positive","Even length"], 1, "Sorting is what makes moving l or r safe."),
 Q("Time complexity of pair sum with two pointers (already sorted):", ["O(n²)","O(n log n)","O(n)","O(1)"], 2, "Each step moves one pointer; at most n steps."),
 Q("Longest substring without repeats of \"pwwkew\":", ["2","3","4","6"], 1, "\"wke\" has length 3."),
 Q("Sliding window fits best when the problem asks about:", ["Any subsequence","Contiguous subarray/substring","Tree paths","Graph cycles"], 1, "Windows are contiguous."),
 Q("In a window, when do you move l?", ["Every step","When the window breaks the rule","Never","Only at the end"], 1, "Shrink until the window is valid again."),
],
cards=[{"front":"Two pointers signal","back":"Sorted array + pair/triplet condition, or in-place partitioning. O(n) instead of O(n²)."},
 {"front":"Sliding window signal","back":"Longest/shortest/count of contiguous subarray or substring satisfying a condition updatable in O(1)."},
 {"front":"Sliding window template","back":"for r in range(n): add a[r]; while invalid: remove a[l]; l += 1; update answer."},
 {"front":"3Sum idea","back":"Sort, fix i, run two pointers on the rest, skip duplicates. O(n²)."}],
sources=[{"type":"practice","name":"LeetCode: Two Sum II","url":"https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/","why":"Canonical first problem","score":26},
 {"type":"book","name":"Competitive Programmer's Handbook","url":"https://cses.fi/book/book.pdf","why":"Free, precise","score":23},
 {"type":"visualiser","name":"Python Tutor","url":"https://pythontutor.com/","why":"Watch pointers move","score":24}],
askPrompt="Give me 5 more two-pointer / sliding-window problems in increasing difficulty, with only the key insight for each (no code)."))

os.makedirs(OUT, exist_ok=True)
for l in L:
    topic = l.pop("topic")
    for q in l["quiz"]:
        assert 0 <= q["answer"] < len(q["options"]), q["q"]
    l.update(generatedAt=NOW, by="Claude")
    with open(os.path.join(OUT, slug(topic) + ".json"), "w", encoding="utf-8") as f:
        json.dump(l, f, ensure_ascii=False, indent=1)
    print(slug(topic))
