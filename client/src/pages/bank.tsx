import React from 'react';

const BankList = () => {
  const bankNames = [
    'ICICI Bank',
    
  ];

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Available Banks</h2>
      <ul className="list-disc pl-6">
        {bankNames.map((bank, index) => (
          <li key={index}>{bank}</li>
        ))}
      </ul>
    </div>
  );
};

export default BankList;
