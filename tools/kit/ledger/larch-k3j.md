# Witness ledger: larch k3j

Traceback (most recent call last):
  File "tools/kit/ledger.py", line 14, in <module>
    print(f"Score (v3, labels {sc['labels']}): lines {h['lines_normal']*100:.0f}% (loose {h['lines_loose']*100:.0f}%), dash {L['dash_instances_matched']}/{L['dashes']} (score {h['dash_score']*100:.0f}%), extras {h['extras_m2']:.0f} m2, violations {h['violations_union_m2']:.1f} m2\n")
                                                                                                                                                                                ~~~~~~~~~~~~~~~^~~~
TypeError: unsupported operand type(s) for *: 'NoneType' and 'int'
