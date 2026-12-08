import os
base = '/workspace/work/aqua-karakuri/'
p = base + 'ios/App/App/CapApp-SPM/Package.swift'
s = open(p).read()
s = s.replace('        .package(name: "CapacitorHaptics", path: "../../../node_modules/@capacitor/haptics")\n', '')
s = s.replace('                .product(name: "Cordova", package: "capacitor-swift-pm"),\n                .product(name: "CapacitorHaptics", package: "CapacitorHaptics")\n',
              '                .product(name: "Cordova", package: "capacitor-swift-pm")\n')
open(p, 'w').write(s)

p = base + 'ios/App/App.xcodeproj/project.pbxproj'
s = open(p).read()
s = s.replace('jp.signlink.GongBoxing', 'jp.signlink.AquaKarakuri')
s = s.replace('\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */ = {isa = PBXBuildFile; fileRef = 2FAD9762203C412B000D30F8 /* config.xml */; };',
              '\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */ = {isa = PBXBuildFile; fileRef = 2FAD9762203C412B000D30F8 /* config.xml */; };\n\t\tA0A1A2A32F00000100000001 /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = A0A1A2A22F00000100000001 /* PrivacyInfo.xcprivacy */; };')
s = s.replace('\t\t2FAD9762203C412B000D30F8 /* config.xml */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = config.xml; sourceTree = "<group>"; };',
              '\t\t2FAD9762203C412B000D30F8 /* config.xml */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = config.xml; sourceTree = "<group>"; };\n\t\tA0A1A2A22F00000100000001 /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };')
s = s.replace('\t\t\t\t504EC3131FED79650016851F /* Info.plist */,',
              '\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n\t\t\t\tA0A1A2A22F00000100000001 /* PrivacyInfo.xcprivacy */,')
s = s.replace('\t\t\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */,',
              '\t\t\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */,\n\t\t\t\tA0A1A2A32F00000100000001 /* PrivacyInfo.xcprivacy in Resources */,')
open(p, 'w').write(s)
print(s.count('jp.signlink.AquaKarakuri'), 'bundle lines; privacy refs', s.count('PrivacyInfo.xcprivacy'))
print(open(base + 'ios/App/App/CapApp-SPM/Package.swift').read())
